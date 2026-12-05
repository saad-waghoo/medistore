"""
Synthetic clinic notes written from a patient's structured record.

Synthea's CSV export has no free text, so notes are composed from what is true in
the record at each encounter, with varied phrasing and the abbreviations real
notes use (HTN, T2DM, CKD). Because every statement comes from structured data,
the summariser can be scored against ground truth instead of eyeballed.
"""
from __future__ import annotations

import random
import re
from datetime import date, timedelta

import pandas as pd

from .schema import Note, PatientDoc

CLINICAL_CLASSES = {"wellness", "ambulatory", "outpatient", "emergency", "inpatient", "urgentcare"}

VARIANTS = {
    "hypertension": ["HTN", "hypertension", "essential hypertension"],
    "diabetes": ["T2DM", "type 2 diabetes", "DM2"],
    "prediabetes": ["prediabetes", "impaired fasting glucose"],
    "obesity": ["obesity", "BMI >30"],
    "chronic kidney disease": ["CKD", "chronic kidney disease"],
    "heart disease": ["CAD", "coronary heart disease"],
    "heart failure": ["CHF", "heart failure"],
    "atrial fibrillation": ["AF", "atrial fibrillation"],
    "hyperlipidemia": ["hyperlipidemia", "dyslipidemia"],
    "anemia": ["anemia"],
    "asthma": ["asthma"],
    "copd": ["COPD"],
}


def _phrase(concept: str, rng: random.Random) -> str:
    return rng.choice(VARIANTS.get(concept, [concept]))


def _strength(display: str) -> str:
    m = re.search(r"(\d+(?:\.\d+)?)\s*(MG|MCG|UNT/ML|MG/ML)", display, re.I)
    return f" {m.group(1)} {m.group(2).lower().replace('unt', 'units')}" if m else ""


def _near(readings, when: date, days: int = 2):
    best = None
    for r in readings or []:
        if abs((r.date - when).days) <= days and (best is None or abs((r.date - when).days) < abs((best.date - when).days)):
            best = r
    return best


def _reason(row) -> str:
    raw = row.REASONDESCRIPTION if isinstance(row.REASONDESCRIPTION, str) else row.DESCRIPTION
    raw = re.sub(r"\s*\((?:procedure|disorder|finding|situation|regime/therapy)\)", "", raw)
    return raw[0].lower() + raw[1:] if raw else "review"


def write_notes(doc: PatientDoc, encounters: pd.DataFrame, seed: int, limit: int = 6) -> list[Note]:
    rng = random.Random(seed)
    enc = encounters[encounters.ENCOUNTERCLASS.isin(CLINICAL_CLASSES)].sort_values("START").tail(limit)
    notes: list[Note] = []
    for row in enc.itertuples():
        when = date.fromisoformat(row.START[:10])
        reason = _reason(row)
        problems = [c.name for c in doc.conditions if (c.onset is None or c.onset <= when) and c.active]
        meds = [m for m in doc.medications if m.start and m.start <= when + timedelta(days=1) and (m.active or m.start >= when - timedelta(days=365))]
        started = [m for m in meds if m.start and abs((m.start - when).days) <= 1]
        ongoing = [m for m in meds if m not in started]

        s = []
        opener = rng.choice(
            [
                f"Presents for {reason}.",
                f"Seen today for {reason}.",
                f"{doc.age}-year-old {doc.sex} here for {reason}.",
                f"Visit for {reason}.",
            ]
        )
        s.append(opener)

        sys_r, dia_r = _near(doc.vitals.get("systolic"), when), _near(doc.vitals.get("diastolic"), when)
        hr, wt, glu = (_near(doc.vitals.get(k), when) for k in ("heart_rate", "weight", "glucose"))
        vit = []
        if sys_r and dia_r:
            vit.append(f"BP {sys_r.value:.0f}/{dia_r.value:.0f}")
        if hr:
            vit.append(f"HR {hr.value:.0f}")
        if wt:
            vit.append(f"wt {wt.value:.1f} kg")
        if vit:
            s.append(rng.choice(["Vitals: ", "Obs: ", ""]) + ", ".join(vit) + ".")
        if glu:
            s.append(f"Glucose {glu.value:.0f} mg/dL.")

        if problems:
            listed = ", ".join(_phrase(p, rng) for p in problems[:5])
            s.append(rng.choice([f"PMH: {listed}.", f"Known {listed}.", f"Background of {listed}."]))
            if "hypertension" in problems and sys_r:
                s.append("BP above goal." if sys_r.value >= 140 or (dia_r and dia_r.value >= 90) else "BP at goal.")

        if started:
            s.append("Started " + ", ".join(f"{m.name}{_strength(m.display)}" for m in started[:3]) + ".")
        if ongoing:
            s.append(rng.choice(["Continue ", "Remains on ", "Current meds: "]) + ", ".join(m.name for m in ongoing[:4]) + ".")
        if rng.random() < 0.4:
            s.append("Allergies: " + ", ".join(doc.allergies) + "." if doc.allergies else "NKDA.")
        s.append(rng.choice(["Follow up in 3 months.", "Return if symptoms worsen.", "Review at next visit.", "Labs ordered."]))

        notes.append(Note(date=when, title=reason[0].upper() + reason[1:], text=" ".join(s)))
    return notes
