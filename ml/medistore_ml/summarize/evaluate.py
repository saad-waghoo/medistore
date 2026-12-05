"""
Evaluate patient-history summaries on synthetic Synthea patients.

  .venv/bin/python -m medistore_ml.summarize.evaluate

Because the notes were written from structured data, every claim can be checked:
  problem recall      share of the patient's active problems the summary mentions
  medication recall   share of current medications mentioned
  unsupported rate    share of drug/condition mentions that the record can't back up
                      (the hallucination measure that matters clinically)
  ROUGE-L             overlap with the structured facts, a secondary signal
"""
from __future__ import annotations

import json
import random
import time

import numpy as np
from rouge_score import rouge_scorer

from ..notes import VARIANTS  # noqa: F401
from ..vocab import DRUG_CLASSES
from ..paths import REPORTS
from ..synthea import load_patients
from .model import extractive_baseline, facts_text, guard, llm, mentions, notes_prompt, supported

N_PATIENTS = 40
MODELS = ["Qwen/Qwen2.5-0.5B-Instruct", "Qwen/Qwen2.5-1.5B-Instruct"]


def score(text: str, doc) -> dict:
    m = mentions(text)
    sup = supported(doc)
    conds = set(doc.active_conditions)
    # Only count medications the entity matcher can recognise; anything else would be
    # scored as "missed" no matter what the summary said.
    meds = {m for m in doc.active_medications if DRUG_CLASSES.get(m)}
    mc = {c for k, c in m if k == "condition"}
    md = {c for k, c in m if k == "drug"}
    unsupported = [c for k, c in m if (k, c) not in sup]
    return {
        "problem_recall": len(mc & conds) / len(conds) if conds else None,
        "medication_recall": len(md & meds) / len(meds) if meds else None,
        "mentions": len(m),
        "unsupported": unsupported,
        "words": len(text.split()),
    }


def agg(rows: list[dict]) -> dict:
    def mean(k):
        v = [r[k] for r in rows if r[k] is not None]
        return float(np.mean(v)) if v else None

    total_mentions = sum(r["mentions"] for r in rows)
    total_unsup = sum(len(r["unsupported"]) for r in rows)
    return {
        "problem_recall": mean("problem_recall"),
        "medication_recall": mean("medication_recall"),
        "unsupported_mention_rate": total_unsup / total_mentions if total_mentions else 0.0,
        "summaries_with_any_unsupported": float(np.mean([bool(r["unsupported"]) for r in rows])),
        "rouge_l": mean("rouge_l"),
        "mean_words": mean("words"),
        "mean_seconds": mean("seconds"),
    }


def main() -> None:
    pts = [p for p in load_patients() if len(p.notes) >= 3 and p.active_conditions]
    random.Random(7).shuffle(pts)
    pts = pts[:N_PATIENTS]
    print(f"Evaluating on {len(pts)} synthetic patients")
    rouge = rouge_scorer.RougeScorer(["rougeL"], use_stemmer=True)

    systems: dict[str, list[dict]] = {}
    examples: dict[str, dict] = {}

    def record(name: str, doc, text: str, seconds: float, extra: dict | None = None):
        r = score(text, doc) | {"seconds": seconds}
        r["rouge_l"] = rouge.score(facts_text(doc), text)["rougeL"].fmeasure if text else 0.0
        systems.setdefault(name, []).append(r | (extra or {}))
        if doc.id == pts[0].id:
            examples[name] = {"text": text} | (extra or {})

    for doc in pts:
        t0 = time.time()
        record("Extractive baseline (lead sentences)", doc, extractive_baseline(doc), time.time() - t0)

    for model in MODELS:
        short = model.split("/")[-1]
        gen = llm(model)
        gen.generate("warm up", max_new_tokens=4)
        for i, doc in enumerate(pts):
            t0 = time.time()
            raw = gen.generate(notes_prompt(doc))
            dt = time.time() - t0
            record(f"{short}, notes only", doc, raw, dt)
            kept, dropped = guard(raw, doc)
            record(f"{short} + guard", doc, kept, dt, {"dropped_sentences": len(dropped)})
            record(f"{short} + guard + facts (deployed)", doc, facts_text(doc) + " " + kept, dt)
            if i % 10 == 0:
                print(f"  {short}: {i + 1}/{len(pts)}")

    report = {"patients": len(pts), "note": "Synthetic Synthea patients; notes generated from structured data.", "systems": {}, "example_patient": {"facts": facts_text(pts[0]), "outputs": examples}}
    for name, rows in systems.items():
        a = agg(rows)
        if "dropped_sentences" in rows[0]:
            a["sentences_dropped_per_summary"] = float(np.mean([r["dropped_sentences"] for r in rows]))
        report["systems"][name] = a
        print(
            f"{name:44} problems {a['problem_recall']:.2f}  meds {a['medication_recall'] or 0:.2f}  "
            f"unsupported {a['unsupported_mention_rate']:.3f}  any-unsupported {a['summaries_with_any_unsupported']:.2f}  "
            f"ROUGE-L {a['rouge_l']:.2f}  {a['mean_seconds']:.1f}s"
        )
    (REPORTS / "summarize.json").write_text(json.dumps(report, indent=2, default=str))
    print(f"Wrote {REPORTS / 'summarize.json'}")


if __name__ == "__main__":
    main()
