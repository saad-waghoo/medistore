"""
Plain-English patient search: "patients on metformin with high BP".

The query is parsed into explicit constraints (on a drug or drug class, has a
condition, a vital-sign threshold, age, sex), each phrase is normalised to a
clinical concept, and the constraints are executed against the structured
record. A pretrained sentence encoder does the normalisation, so "blood
thinners", "narcotics" or a typo still land on the right concept.

Why parse instead of embedding the whole query and retrieving? Because "high BP"
is a threshold on a number and "not on statins" is a negation; dense retrieval
gets neither right (see reports/search.json). Every match also comes back with
the evidence that satisfied each constraint, so a clinician can check it.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Literal

import numpy as np
from rapidfuzz import fuzz, process

from ..schema import PatientDoc
from ..vocab import CLASS_ALIASES, CONDITION_ALIASES, DRUG_CLASSES, classes_of

EMBEDDER = "BAAI/bge-small-en-v1.5"
EMBED_THRESHOLD = 0.80
FUZZY_THRESHOLD = 88

Kind = Literal["condition", "drug", "class"]

# ---------------------------------------------------------------- constraints


@dataclass
class Constraint:
    kind: str  # condition | drug | class | vital | age | sex | allergy
    value: str | tuple
    negate: bool = False
    any_of: list["Constraint"] = field(default_factory=list)  # OR group

    def label(self) -> str:
        if self.any_of:
            return " or ".join(c.label() for c in self.any_of)
        neg = "not " if self.negate else ""
        match self.kind:
            case "condition":
                return f"{'no ' if self.negate else ''}{self.value}"
            case "drug" | "class":
                return f"{neg}on {self.value}"
            case "allergy":
                return f"allergic to {self.value}"
            case "sex":
                return f"{self.value}"
            case "age":
                op, n = self.value
                return {">=": f"aged {n}+", "<": f"under {n}", ">": f"over {n}"}[op]
            case "vital":
                key, op, n = self.value
                if key == "bp_high":
                    return "latest BP ≥ 140/90"
                return f"latest {VITAL_LABEL.get(key, key)} {op} {n:g}"
        return str(self.value)


VITAL_LABEL = {"systolic": "systolic BP", "diastolic": "diastolic BP", "glucose": "glucose", "bmi": "BMI", "egfr": "eGFR", "hba1c": "HbA1c"}


@dataclass
class ParsedQuery:
    text: str
    constraints: list[Constraint]
    unmatched: list[str]

    def explain(self) -> list[str]:
        return [c.label() for c in self.constraints]


# ---------------------------------------------------------------- concept index


@dataclass(frozen=True)
class Alias:
    kind: Kind
    concept: str
    text: str


def _aliases(extra_drugs: tuple[str, ...] = ()) -> list[Alias]:
    out: list[Alias] = []
    for concept, al in CONDITION_ALIASES.items():
        out += [Alias("condition", concept, concept)] + [Alias("condition", concept, a) for a in al]
    for drug in set(DRUG_CLASSES) | set(extra_drugs):
        if DRUG_CLASSES.get(drug) is not None and drug not in {"sodium"}:
            out.append(Alias("drug", drug, drug))
    classes = {c for cs in DRUG_CLASSES.values() for c in cs}
    for c in classes:
        out.append(Alias("class", c, c))
    for c, al in CLASS_ALIASES.items():
        out += [Alias("class", c, a) for a in al]
    return out


@lru_cache(maxsize=1)
def _encoder():
    from sentence_transformers import SentenceTransformer

    import torch

    dev = "mps" if torch.backends.mps.is_available() else "cpu"
    return SentenceTransformer(EMBEDDER, device=dev)


def embed(texts: list[str]) -> np.ndarray:
    return _encoder().encode(texts, batch_size=64, normalize_embeddings=True, show_progress_bar=False)


class ConceptIndex:
    def __init__(self, use_embeddings: bool = True):
        self.aliases = _aliases()
        self.by_text = {a.text: a for a in self.aliases}
        self.use_embeddings = use_embeddings
        self._vecs = embed([a.text for a in self.aliases]) if use_embeddings else None

    def match(self, phrase: str, kinds: set[Kind] | None = None) -> tuple[Alias, float, str] | None:
        """Exact, then fuzzy (typos), then embedding (synonyms). Returns (alias, score, method)."""
        phrase = phrase.strip()
        if not phrase:
            return None
        pool = [a for a in self.aliases if kinds is None or a.kind in kinds]
        # 1. exact on the whole phrase, then the longest n-gram inside it
        words = phrase.split()
        for n in range(len(words), 0, -1):
            for i in range(len(words) - n + 1):
                gram = " ".join(words[i : i + n])
                hit = next((a for a in pool if a.text == gram), None)
                if hit:
                    return hit, 1.0, "exact"
        # 2. fuzzy, for typos ("metfromin"); only on words long enough to be meaningful
        choices = {i: a.text for i, a in enumerate(pool)}
        for gram in sorted({" ".join(words[i : i + n]) for n in (1, 2, 3) for i in range(len(words) - n + 1)}, key=len, reverse=True):
            if len(gram) < 5:
                continue
            best = process.extractOne(gram, choices, scorer=fuzz.ratio)
            if best and best[1] >= FUZZY_THRESHOLD:
                return pool[best[2]], best[1] / 100, "fuzzy"
        # 3. embedding similarity, for synonyms the alias list doesn't spell out
        if self.use_embeddings:
            idx = [i for i, a in enumerate(self.aliases) if kinds is None or a.kind in kinds]
            q = embed([phrase])[0]
            sims = self._vecs[idx] @ q
            j = int(np.argmax(sims))
            if sims[j] >= EMBED_THRESHOLD:
                return self.aliases[idx[j]], float(sims[j]), "embedding"
        return None


@lru_cache(maxsize=2)
def concept_index(use_embeddings: bool = True) -> ConceptIndex:
    return ConceptIndex(use_embeddings)


# ---------------------------------------------------------------- parser

STOP = {
    "patients", "patient", "pts", "people", "persons", "anyone", "everyone", "all", "show", "me", "list", "find",
    "who", "whose", "are", "is", "the", "a", "an", "my", "any", "of", "currently", "being", "which", "that",
    "those", "ones", "please", "get", "give", "in", "there", "do", "does", "i", "have", "seen",
}

NUM = r"(\d+(?:\.\d+)?)"
GT = r"(?:over|above|greater than|more than|higher than|exceeding|>=?|at least)"
LT = r"(?:under|below|less than|lower than|<=?)"

VITAL_WORDS = {
    "systolic": r"(?:systolic(?: bp| blood pressure)?|bp|blood pressure)",
    "diastolic": r"(?:diastolic(?: bp| blood pressure)?)",
    "glucose": r"(?:glucose|blood sugar|sugar|bg)",
    "bmi": r"(?:bmi|body mass index)",
    "egfr": r"(?:egfr|gfr|kidney function)",
    "hba1c": r"(?:hba1c|a1c|hemoglobin a1c)",
}

QUALITATIVE = [
    (r"\b(?:high|elevated|raised|uncontrolled|poorly controlled|above[- ]goal)\s+(?:bp|blood pressures?|blood pressure readings?)\b|\b(?:bp|blood pressure) (?:is |was )?(?:high|elevated|above goal|uncontrolled)\b|\buncontrolled (?:htn|hypertension)\b", ("bp_high", ">=", 140.0)),
    (r"\b(?:high|elevated|raised)\s+(?:blood sugar|glucose|sugars?|blood glucose)\b|\bhyperglycemi[ac]\b", ("glucose", ">=", 126.0)),
    (r"\b(?:low|reduced|poor|impaired)\s+(?:egfr|gfr|kidney function|renal function)\b", ("egfr", "<", 60.0)),
]

AGE_WORDS = [
    (r"\b(?:children|kids|child|pediatric|paediatric|minors|under[- ]18s?)\b", ("<", 18)),
    (r"\b(?:elderly|seniors|older adults|geriatric|older patients)\b", (">=", 65)),
    (r"\b(?:adults)\b", (">=", 18)),
]

SEX_WORDS = [
    (r"\b(?:women|woman|female|females|ladies|girls)\b", "female"),
    (r"\b(?:men|man|male|males|gentlemen|boys)\b", "male"),
]

CUES = [
    # order matters: longer/negated cues first
    (r"\b(?:not on|not taking|off|never on|isn't on|aren't on|without (?:any )?(?=\w+ (?:meds?|medications?|pills?)))\s*", "drug", True),
    (r"\b(?:not diagnosed with|without|no history of|free of|no)\s+", "condition", True),
    (r"\b(?:allergic to|allergy to|allergies to)\s+", "allergy", False),
    (r"\b(?:on|taking|takes|prescribed|using|receiving|treated with|who take)\s+", "drug", False),
    (r"\b(?:with|having|has|diagnosed with|suffering from|history of|who have|known)\s+", "condition", False),
]
CUE_RE = re.compile("|".join(f"(?P<c{i}>{p})" for i, (p, _, _) in enumerate(CUES)))
SPLIT_RE = re.compile(r"\s*(?:,|;|\band\b|\bbut\b|\bwho\b|\bthat\b)\s*")


def _strip_span(text: str, span: tuple[int, int]) -> str:
    return text[: span[0]] + " " + text[span[1] :]


def parse(query: str, index: ConceptIndex | None = None) -> ParsedQuery:
    index = index or concept_index()
    q = " " + re.sub(r"\s+", " ", query.lower().replace("’", "'")).strip(" ?.!") + " "
    cons: list[Constraint] = []

    # 1. numeric vitals ("systolic over 150", "glucose above 200")
    for key, words in VITAL_WORDS.items():
        for op_re, op in ((GT, ">="), (LT, "<")):
            for m in list(re.finditer(rf"\b{words}\s*(?:of |reading |readings |levels? )?{op_re}\s*{NUM}", q)):
                cons.append(Constraint("vital", (key, op, float(m.group(1)))))
                q = _strip_span(q, m.span())

    # 2. qualitative vitals ("high BP", "low eGFR")
    for pattern, value in QUALITATIVE:
        m = re.search(pattern, q)
        if m:
            cons.append(Constraint("vital", value))
            q = _strip_span(q, m.span())

    # 3. age and sex
    for m in list(re.finditer(rf"\b(?:aged |age |who are )?(?:over|older than|above|aged over|>)\s*(\d{{1,3}})(?:\s*(?:years? old|yo|y/o|years))?\b", q)):
        cons.append(Constraint("age", (">", int(m.group(1)))))
        q = _strip_span(q, m.span())
    for m in list(re.finditer(rf"\b(?:under|younger than|below|<)\s*(\d{{1,3}})(?:\s*(?:years? old|yo|y/o|years))?\b", q)):
        cons.append(Constraint("age", ("<", int(m.group(1)))))
        q = _strip_span(q, m.span())
    for pattern, value in AGE_WORDS:
        m = re.search(pattern, q)
        if m:
            cons.append(Constraint("age", value))
            q = _strip_span(q, m.span())
    for pattern, value in SEX_WORDS:
        m = re.search(pattern, q)
        if m:
            cons.append(Constraint("sex", value))
            q = _strip_span(q, m.span())

    # 4. split the rest into cue-led segments: "on metformin", "with ckd", "not on statins"
    segments: list[tuple[str | None, bool, str]] = []
    pos, cur_kind, cur_neg = 0, None, False
    for m in CUE_RE.finditer(q):
        if m.start() > pos:
            segments.append((cur_kind, cur_neg, q[pos : m.start()]))
        gi = next(i for i in range(len(CUES)) if m.group(f"c{i}"))
        cur_kind, cur_neg = CUES[gi][1], CUES[gi][2]
        pos = m.end()
    segments.append((cur_kind, cur_neg, q[pos:]))

    unmatched: list[str] = []
    for kind, neg, seg in segments:
        for part in SPLIT_RE.split(seg):
            alts = [a for a in re.split(r"\s+or\s+", part) if a.strip()]
            group: list[Constraint] = []
            for alt in alts:
                words = [w for w in re.findall(r"[a-z0-9\-+/]+", alt) if w not in STOP]
                words = [w for w in words if not re.fullmatch(r"meds?|medications?|pills?|drugs?|tablets?|diagnosis|readings?", w)] or words
                phrase = " ".join(words)
                if not phrase:
                    continue
                if kind == "allergy":
                    group.append(Constraint("allergy", phrase))
                    continue
                kinds: set[Kind] | None = {"drug", "class"} if kind == "drug" else {"condition"} if kind == "condition" else None
                hit = index.match(phrase, kinds)
                if hit is None and kinds is not None:
                    hit = index.match(phrase, None)  # cue may be loose ("with statins")
                if hit is None:
                    unmatched.append(phrase)
                    continue
                alias = hit[0]
                group.append(Constraint(alias.kind, alias.concept, negate=neg))
            if len(group) == 1:
                cons.append(group[0])
            elif group:
                cons.append(Constraint("or", "", any_of=group))
    return ParsedQuery(query, cons, unmatched)


# ---------------------------------------------------------------- execution


def _fmt_date(d) -> str:
    return d.isoformat() if d else ""


def check(doc: PatientDoc, c: Constraint) -> tuple[bool, str]:
    """Does the patient satisfy the constraint, and what in the record shows it?"""
    if c.any_of:
        for sub in c.any_of:
            ok, why = check(doc, sub)
            if ok:
                return True, why
        return False, ""
    ok, why = _check(doc, c)
    return (not ok, f"no {c.value} on record" if c.kind == "condition" else f"not on {c.value}") if c.negate else (ok, why)


def _check(doc: PatientDoc, c: Constraint) -> tuple[bool, str]:
    match c.kind:
        case "condition":
            hit = next((x for x in doc.conditions if x.active and x.name == c.value), None)
            return (True, f"{hit.name}" + (f" since {hit.onset.year}" if hit.onset else "")) if hit else (False, "")
        case "drug":
            hit = next((m for m in doc.medications if m.active and m.name == c.value), None)
            return (True, hit.display or hit.name) if hit else (False, "")
        case "class":
            hit = next((m for m in doc.medications if m.active and c.value in classes_of(m.name)), None)
            return (True, f"{hit.name} ({c.value})") if hit else (False, "")
        case "allergy":
            hit = next((a for a in doc.allergies if c.value in a.lower()), None)
            return (True, f"allergy: {hit}") if hit else (False, "")
        case "sex":
            return doc.sex == c.value, doc.sex
        case "age":
            op, n = c.value
            if doc.age is None:
                return False, ""
            ok = doc.age >= n if op == ">=" else doc.age > n if op == ">" else doc.age < n
            return ok, f"age {doc.age}"
        case "vital":
            key, op, n = c.value
            if key == "bp_high":
                s, d = _latest(doc, "systolic"), _latest(doc, "diastolic")
                if not s or not d:
                    return False, ""
                return (s.value >= 140 or d.value >= 90), f"BP {s.value:.0f}/{d.value:.0f} on {_fmt_date(s.date)}"
            r = _latest(doc, key)
            if not r:
                return False, ""
            ok = r.value >= n if op == ">=" else r.value < n
            return ok, f"{VITAL_LABEL.get(key, key)} {r.value:g} on {_fmt_date(r.date)}"
    return False, ""


def _latest(doc: PatientDoc, key: str):
    rs = doc.vitals.get(key) or []
    return max(rs, key=lambda r: r.date) if rs else None


@dataclass
class Match:
    id: str
    name: str
    evidence: list[str]


def search(query: str, patients: list[PatientDoc], index: ConceptIndex | None = None) -> tuple[ParsedQuery, list[Match]]:
    parsed = parse(query, index)
    if not parsed.constraints:
        return parsed, []
    out = []
    for doc in patients:
        ev = []
        for c in parsed.constraints:
            ok, why = check(doc, c)
            if not ok:
                break
            if why:
                ev.append(why)
        else:
            out.append(Match(doc.id, doc.name, ev))
    return parsed, out


# ---------------------------------------------------------------- dense retrieval baseline


def profile_text(doc: PatientDoc) -> str:
    parts = [
        f"{doc.age}-year-old {doc.sex}.",
        "Conditions: " + ", ".join(doc.active_conditions) + "." if doc.active_conditions else "",
        "Medications: " + ", ".join(doc.active_medications) + "." if doc.active_medications else "",
    ]
    parts += [n.text for n in doc.notes[-4:]]
    return " ".join(p for p in parts if p)


class DenseBaseline:
    """Embed each patient's profile and notes; return everyone above a similarity threshold."""

    QUERY_PREFIX = "Represent this sentence for searching relevant passages: "

    def __init__(self, patients: list[PatientDoc]):
        self.patients = patients
        self.vecs = embed([profile_text(p) for p in patients])

    def scores(self, query: str) -> np.ndarray:
        return self.vecs @ embed([self.QUERY_PREFIX + query])[0]

    def search(self, query: str, threshold: float) -> list[str]:
        s = self.scores(query)
        return [p.id for p, v in zip(self.patients, s) if v >= threshold]
