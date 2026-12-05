"""
Photo of a paper prescription -> structured fields.

  preprocess (DSP, see preprocess.py) -> docTR OCR (pretrained DBNet detector +
  CRNN recogniser) -> rebuild text rows from word boxes -> label-anchored field
  extraction with fuzzy drug-name matching and date normalisation.
"""
from __future__ import annotations

import re
import time
from dataclasses import dataclass, field
from datetime import date, datetime
from functools import lru_cache

import numpy as np
from rapidfuzz import fuzz, process

from .preprocess import DEFAULT, Steps, preprocess
from .render import DRUGS

DRUG_NAMES = sorted({d for d, _, _ in DRUGS} | {
    "Atenolol", "Warfarin", "Clopidogrel", "Furosemide", "Gabapentin", "Insulin", "Montelukast", "Pantoprazole",
    "Rosuvastatin", "Tramadol", "Naproxen", "Acetaminophen", "Ciprofloxacin", "Nitrofurantoin", "Escitalopram",
})
FORMS = ["tablet", "capsule", "inhaler", "spray", "liquid", "cream", "drops", "injection", "patch", "suspension"]
LABELS = r"(patient|name|d\.?o\.?b\.?|date|sig|qty|quantity|refills?|disp(?:ense)?)"


@dataclass
class Word:
    text: str
    conf: float
    x0: float
    y0: float
    x1: float
    y1: float


@dataclass
class OcrResult:
    fields: dict
    confidence: dict
    rows: list[str]
    seconds: float
    info: dict = field(default_factory=dict)


# ---------------------------------------------------------------- OCR engine


@lru_cache(maxsize=1)
def _predictor():
    import torch
    from doctr.models import ocr_predictor

    model = ocr_predictor(det_arch="db_resnet50", reco_arch="crnn_vgg16_bn", pretrained=True, assume_straight_pages=True)
    if torch.backends.mps.is_available():
        try:
            model = model.to("mps")
        except Exception:  # some ops lack MPS kernels on older torch; CPU is fine
            pass
    return model


def read_words(rgb: np.ndarray) -> list[Word]:
    res = _predictor()([rgb])
    words: list[Word] = []
    for block in res.pages[0].blocks:
        for line in block.lines:
            for w in line.words:
                (x0, y0), (x1, y1) = w.geometry
                words.append(Word(w.value, float(w.confidence), x0, y0, x1, y1))
    return words


def rows_from_words(words: list[Word]) -> list[list[Word]]:
    """Group words into visual rows by vertical overlap, then order left to right."""
    if not words:
        return []
    hs = sorted(w.y1 - w.y0 for w in words)
    tol = 0.55 * hs[len(hs) // 2]
    rows: list[list[Word]] = []
    for w in sorted(words, key=lambda w: (w.y0 + w.y1) / 2):
        cy = (w.y0 + w.y1) / 2
        if rows and abs(cy - np.mean([(x.y0 + x.y1) / 2 for x in rows[-1]])) <= tol:
            rows[-1].append(w)
        else:
            rows.append([w])
    return [sorted(r, key=lambda w: w.x0) for r in rows]


# ---------------------------------------------------------------- field extraction


def _digits(s: str) -> str:
    return s.translate(str.maketrans({"O": "0", "o": "0", "l": "1", "I": "1", "|": "1", "S": "5", "B": "8", "Z": "2"}))


DATE_FORMATS = ["%Y-%m-%d", "%m/%d/%Y", "%d %b %Y", "%b %d, %Y", "%b %d %Y", "%d/%m/%Y", "%Y/%m/%d"]


def parse_date(s: str) -> str | None:
    s = s.strip().strip(".,;:")
    candidates = {s, _digits(s), re.sub(r"\s*,\s*", ", ", s)}
    m = re.search(r"\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}/\d{1,2}/\d{4}|\d{1,2}\s+[A-Za-z]{3}\s+\d{4}|[A-Za-z]{3}\s+\d{1,2},?\s+\d{4}", _digits(s) if re.search(r"\d", s) else s)
    if m:
        candidates.add(m.group(0))
    for c in candidates:
        for fmt in DATE_FORMATS:
            try:
                return datetime.strptime(c, fmt).date().isoformat()
            except ValueError:
                continue
    return None


def _segments(row: str) -> list[tuple[str, str]]:
    """'Name: Ann Lee DOB: 1980-01-02' -> [('name','Ann Lee'), ('dob','1980-01-02')]"""
    out = []
    # (?![a-z]) so "Signature" is not read as the "Sig" label
    hits = list(re.finditer(rf"\b{LABELS}(?![a-z])\s*[:.;]?", row, re.I))
    for i, m in enumerate(hits):
        end = hits[i + 1].start() if i + 1 < len(hits) else len(row)
        label = m.group(1).lower().replace(".", "")
        out.append((label, row[m.end() : end].strip(" :;.,")))
    return out


def extract(rows: list[list[Word]]) -> tuple[dict, dict]:
    texts = [" ".join(w.text for w in r) for r in rows]
    conf_of = lambda r: float(np.mean([w.conf for w in r])) if r else 0.0
    fields: dict = {k: None for k in ("patient", "dob", "date", "drug", "strength", "form", "sig", "quantity", "refills", "prescriber")}
    conf: dict = {}

    for i, (t, r) in enumerate(zip(texts, rows)):
        if fields["prescriber"] is None:
            m = re.search(r"\bDr\.?\s+([A-Z][\w'\-]+(?:\s+[A-Z][\w'\-]+)?)", t)
            if m:
                fields["prescriber"], conf["prescriber"] = "Dr. " + m.group(1), conf_of(r)
        for label, val in _segments(t):
            if not val:
                continue
            if label in ("patient", "name") and fields["patient"] is None:
                fields["patient"], conf["patient"] = re.sub(r"[^A-Za-z'\- ]", "", val).strip(), conf_of(r)
            elif label == "dob" and fields["dob"] is None:
                fields["dob"], conf["dob"] = parse_date(val), conf_of(r)
            elif label == "date" and fields["date"] is None:
                fields["date"], conf["date"] = parse_date(val), conf_of(r)
            elif label == "sig" and fields["sig"] is None:
                sig = val
                # directions often wrap onto following unlabeled rows
                for nxt in texts[i + 1 : i + 3]:
                    if re.search(rf"\b{LABELS}(?![a-z])", nxt, re.I) or re.match(r"\s*R\s*[xX]", nxt):
                        break
                    sig += " " + nxt
                fields["sig"], conf["sig"] = re.sub(r"\s+", " ", sig).strip(), conf_of(r)
            elif label in ("qty", "quantity", "disp", "dispense") and fields["quantity"] is None:
                m = re.search(r"\d+", _digits(val))
                if m:
                    fields["quantity"], conf["quantity"] = int(m.group(0)), conf_of(r)
            elif label.startswith("refill") and fields["refills"] is None:
                v = _digits(val)
                m = re.search(r"\d+", v)
                fields["refills"] = int(m.group(0)) if m else (0 if re.search(r"none|no|zero", val, re.I) else None)
                conf["refills"] = conf_of(r)

    # The medication line: the row with the best fuzzy drug-name match (usually after "Rx").
    best = (None, 0.0, -1)
    for i, t in enumerate(texts):
        for word in re.findall(r"[A-Za-z]{4,}", t):
            hit = process.extractOne(word, DRUG_NAMES, scorer=fuzz.ratio)
            if hit and hit[1] > best[1]:
                best = (hit[0], hit[1], i)
    if best[0] and best[1] >= 80:
        fields["drug"], conf["drug"] = best[0], conf_of(rows[best[2]]) * best[1] / 100
        line = texts[best[2]]
        m = re.search(r"(\d+(?:[.,]\d+)?)\s*(mg|mcg|meg|g|ml|units?|%)\b", _digits(line).replace("meg", "mcg"), re.I)
        if m:
            fields["strength"] = f"{m.group(1).replace(',', '.')} {m.group(2).lower().replace('meg', 'mcg')}"
        for word in re.findall(r"[A-Za-z]{4,}", line):
            hit = process.extractOne(word.lower(), FORMS, scorer=fuzz.ratio)
            if hit and hit[1] >= 80:
                fields["form"] = hit[0]
    return fields, conf


def read_prescription(rgb: np.ndarray, steps: Steps = DEFAULT) -> OcrResult:
    t0 = time.time()
    img, info = preprocess(rgb, steps)
    rows = rows_from_words(read_words(img))
    fields, conf = extract(rows)
    return OcrResult(fields=fields, confidence=conf, rows=[" ".join(w.text for w in r) for r in rows], seconds=round(time.time() - t0, 2), info=info)


# ---------------------------------------------------------------- comparison helpers (used by evaluation)


def norm(field: str, v) -> str:
    """Comparison form. Accents are folded first: "Tomás" and "Tomas" are the same name,
    and an earlier version stripped "á" entirely, scoring correct reads as wrong."""
    if v is None:
        return ""
    import unicodedata

    s = "".join(ch for ch in unicodedata.normalize("NFKD", str(v)) if not unicodedata.combining(ch))
    if field in ("patient", "prescriber", "drug", "form", "sig"):
        s = re.sub(r"[^a-z0-9 ]", "", s.lower().replace("dr.", "dr "))
        return re.sub(r"\s+", " ", s).strip()
    if field == "strength":
        return re.sub(r"\s+", "", s.lower())
    return s.strip().lower()


def cer(pred: str, truth: str) -> float:
    """Character error rate via Levenshtein distance."""
    from rapidfuzz.distance import Levenshtein

    return Levenshtein.distance(pred, truth) / max(1, len(truth))
