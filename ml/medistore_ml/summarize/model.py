"""
Patient history summaries that can't invent a medication.

  facts      deterministic: active problems, current medications, allergies,
             latest vitals. Pulled from the record, never generated.
  narrative  a small instruction-tuned LLM summarises the recent clinic notes.
  guard      any generated sentence naming a drug or condition that isn't in
             the record is dropped before the clinician sees it.
"""
from __future__ import annotations

import re
import time
from dataclasses import dataclass, field
from functools import lru_cache

from ..notes import VARIANTS
from ..schema import PatientDoc
from ..vocab import CLASS_ALIASES, CONDITION_ALIASES, DRUG_CLASSES

DEFAULT_LLM = "Qwen/Qwen2.5-1.5B-Instruct"

SYSTEM = (
    "You are a clinical documentation assistant. Summarise the patient's recent course using only "
    "what is written in the notes. Never add a diagnosis, medication, test result or recommendation "
    "that is not in the notes. Write 3 or 4 plain sentences for a doctor, no bullet points, no headings."
)

# ---------------------------------------------------------------- entity vocabulary for faithfulness


@lru_cache
def entity_patterns() -> dict[str, tuple[str, re.Pattern]]:
    """surface form -> (kind, canonical concept). Used to find what a summary claims."""
    out: dict[str, tuple[str, str]] = {}
    for concept, al in CONDITION_ALIASES.items():
        for a in [concept, *al, *VARIANTS.get(concept, [])]:
            if len(a) >= 3:
                out[a.lower()] = ("condition", concept)
    for drug, classes in DRUG_CLASSES.items():
        if classes and len(drug) >= 4:
            out[drug] = ("drug", drug)
    return {k: (v[0], v[1], re.compile(rf"(?<![a-z]){re.escape(k)}(?![a-z])", re.I)) for k, v in out.items()}


def mentions(text: str) -> set[tuple[str, str]]:
    found = set()
    for kind, concept, rx in entity_patterns().values():
        if rx.search(text):
            found.add((kind, concept))
    return found


def supported(doc: PatientDoc) -> set[tuple[str, str]]:
    """Everything the record can back up, active or historical."""
    s = {("condition", c.name) for c in doc.conditions} | {("drug", m.name) for m in doc.medications}
    for n in doc.notes:
        s |= mentions(n.text)
    return s


def guard(text: str, doc: PatientDoc) -> tuple[str, list[str]]:
    ok = supported(doc)
    kept, dropped = [], []
    for sent in re.split(r"(?<=[.!?])\s+", text.strip()):
        if not sent:
            continue
        bad = [c for k, c in mentions(sent) if (k, c) not in ok]
        (dropped if bad else kept).append(sent)
    return " ".join(kept), dropped


# ---------------------------------------------------------------- facts


def _latest(doc: PatientDoc, key: str):
    rs = doc.vitals.get(key) or []
    return max(rs, key=lambda r: r.date) if rs else None


def facts(doc: PatientDoc) -> dict:
    s, d = _latest(doc, "systolic"), _latest(doc, "diastolic")
    vit = {}
    if s and d:
        vit["Blood pressure"] = {"value": f"{s.value:.0f}/{d.value:.0f} mmHg", "date": s.date.isoformat(), "flag": "high" if s.value >= 140 or d.value >= 90 else None}
    for key, label, unit, hi in (("glucose", "Glucose", "mg/dL", 126), ("bmi", "BMI", "", 30), ("heart_rate", "Heart rate", "bpm", 100), ("egfr", "eGFR", "", None)):
        r = _latest(doc, key)
        if r:
            flag = "high" if hi is not None and r.value >= hi else ("low" if key == "egfr" and r.value < 60 else None)
            vit[label] = {"value": f"{r.value:g} {unit}".strip(), "date": r.date.isoformat(), "flag": flag}
    return {
        "problems": doc.active_conditions,
        "medications": [m.display or m.name for m in doc.medications if m.active],
        "allergies": doc.allergies,
        "vitals": vit,
    }


def facts_text(doc: PatientDoc) -> str:
    f = facts(doc)
    parts = [f"{doc.age}-year-old {doc.sex}."]
    if f["problems"]:
        parts.append("Active problems: " + ", ".join(f["problems"]) + ".")
    meds = doc.active_medications
    if meds:
        parts.append("Current medications: " + ", ".join(meds) + ".")
    parts.append("Allergies: " + (", ".join(f["allergies"]) if f["allergies"] else "none recorded") + ".")
    if f["vitals"]:
        parts.append("Latest: " + "; ".join(f"{k} {v['value']}" for k, v in f["vitals"].items()) + ".")
    return " ".join(parts)


# ---------------------------------------------------------------- LLM


class LLM:
    def __init__(self, name: str = DEFAULT_LLM):
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer

        self.name = name
        self.device = "mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu"
        dtype = torch.float16 if self.device != "cpu" else torch.float32
        self.tok = AutoTokenizer.from_pretrained(name)
        self.model = AutoModelForCausalLM.from_pretrained(name, torch_dtype=dtype).to(self.device).eval()

    def generate(self, user: str, max_new_tokens: int = 180) -> str:
        import torch

        msgs = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": user}]
        prompt = self.tok.apply_chat_template(msgs, tokenize=False, add_generation_prompt=True)
        enc = self.tok(prompt, return_tensors="pt").to(self.device)
        with torch.no_grad():
            out = self.model.generate(**enc, max_new_tokens=max_new_tokens, do_sample=False, repetition_penalty=1.05, pad_token_id=self.tok.eos_token_id)
        return self.tok.decode(out[0, enc["input_ids"].shape[1] :], skip_special_tokens=True).strip()


@lru_cache(maxsize=2)
def llm(name: str = DEFAULT_LLM) -> LLM:
    return LLM(name)


def notes_prompt(doc: PatientDoc, k: int = 6) -> str:
    recent = sorted(doc.notes, key=lambda n: n.date)[-k:]
    body = "\n".join(f"[{n.date.isoformat()}] {n.title}: {n.text}" for n in recent)
    return f"Clinic notes for a {doc.age}-year-old {doc.sex} patient, oldest first:\n{body}\n\nSummarise the recent course."


# ---------------------------------------------------------------- systems


@dataclass
class Summary:
    facts: dict
    narrative: str
    dropped: list[str] = field(default_factory=list)
    model: str = ""
    seconds: float = 0.0

    def text(self) -> str:
        return (self.narrative + " " if self.narrative else "") + ""


def extractive_baseline(doc: PatientDoc) -> str:
    """Lead-style baseline: the opening and assessment sentences of the three most recent notes."""
    out = []
    for n in sorted(doc.notes, key=lambda n: n.date)[-3:]:
        sents = re.split(r"(?<=\.)\s+", n.text)
        keep = [s for s in sents if re.match(r"(Presents|Seen|Visit|\d+-year)|(PMH|Known|Background)|Started", s)]
        out.extend(keep[:3])
    return " ".join(out)


def summarise(doc: PatientDoc, model: str = DEFAULT_LLM, use_guard: bool = True) -> Summary:
    t0 = time.time()
    narrative, dropped = "", []
    if doc.notes:
        narrative = llm(model).generate(notes_prompt(doc))
        if use_guard:
            narrative, dropped = guard(narrative, doc)
    return Summary(facts=facts(doc), narrative=narrative, dropped=dropped, model=model, seconds=round(time.time() - t0, 2))
