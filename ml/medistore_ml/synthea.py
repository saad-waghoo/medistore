"""Load Synthea CSVs into PatientDocs. Synthea is synthetic: no real person is in this data."""
from __future__ import annotations

import re
import zlib
from datetime import date
from functools import lru_cache

import pandas as pd

from .notes import write_notes
from .paths import DATA
from .schema import Condition, Medication, PatientDoc, Reading
from .vocab import canonical_condition, generic_names

SYN = DATA / "synthea"

OBS = {
    "Systolic Blood Pressure": "systolic",
    "Diastolic Blood Pressure": "diastolic",
    "Heart rate": "heart_rate",
    "Glucose [Mass/volume] in Blood": "glucose",
    "Body Weight": "weight",
    "Body mass index (BMI) [Ratio]": "bmi",
    "Hemoglobin A1c/Hemoglobin.total in Blood": "hba1c",
    "Glomerular filtration rate [Volume Rate/Area] in Serum or Plasma by Creatinine-based formula (MDRD)/1.73 sq M": "egfr",
    "Oxygen saturation in Arterial blood": "spo2",
    "Body temperature": "temperature",
}


def _clean_name(*parts: str) -> str:
    # Synthea appends digits to names ("Sharyl439"); drop them.
    return " ".join(re.sub(r"\d+", "", p) for p in parts if isinstance(p, str) and p).strip()


def _d(s) -> date | None:
    if not isinstance(s, str) or not s:
        return None
    return date.fromisoformat(s[:10])


@lru_cache
def reference_date() -> date:
    """'Today' in the dataset: the last encounter date. Keeps ages and 'active' stable across runs."""
    enc = pd.read_csv(SYN / "encounters.csv", usecols=["START"])
    return date.fromisoformat(enc.START.max()[:10])


@lru_cache
def load_patients(include_deceased: bool = False) -> tuple[PatientDoc, ...]:
    today = reference_date()
    pts = pd.read_csv(SYN / "patients.csv")
    cond = pd.read_csv(SYN / "conditions.csv")
    meds = pd.read_csv(SYN / "medications.csv")
    allg = pd.read_csv(SYN / "allergies.csv")
    obs = pd.read_csv(SYN / "observations.csv", low_memory=False)
    enc = pd.read_csv(SYN / "encounters.csv")
    obs = obs[obs.DESCRIPTION.isin(OBS) & (obs.TYPE == "numeric")]

    docs: list[PatientDoc] = []
    for p in pts.itertuples():
        if isinstance(p.DEATHDATE, str) and p.DEATHDATE and not include_deceased:
            continue
        b = _d(p.BIRTHDATE)
        age = today.year - b.year - ((today.month, today.day) < (b.month, b.day))

        conditions: dict[str, Condition] = {}
        for c in cond[cond.PATIENT == p.Id].itertuples():
            concept = canonical_condition(c.DESCRIPTION)
            if not concept:
                continue
            active = not isinstance(c.STOP, str)
            prev = conditions.get(concept)
            if prev is None or (active and not prev.active):
                conditions[concept] = Condition(name=concept, active=active, onset=_d(c.START))

        medications: dict[str, Medication] = {}
        for m in meds[meds.PATIENT == p.Id].sort_values("START").itertuples():
            active = not isinstance(m.STOP, str)
            for g in generic_names(m.DESCRIPTION):
                prev = medications.get(g)
                if prev is None or active or not prev.active:
                    medications[g] = Medication(name=g, display=m.DESCRIPTION, active=active, start=_d(m.START))

        vitals: dict[str, list[Reading]] = {}
        for o in obs[obs.PATIENT == p.Id].itertuples():
            try:
                v = float(o.VALUE)
            except ValueError:
                continue
            vitals.setdefault(OBS[o.DESCRIPTION], []).append(Reading(date=_d(o.DATE), value=v))
        for k in vitals:
            vitals[k].sort(key=lambda r: r.date)

        allergies = sorted({re.sub(r"\s*\((?:substance|product|organism)\)", "", a.DESCRIPTION) for a in allg[allg.PATIENT == p.Id].itertuples()})

        doc = PatientDoc(
            id=p.Id,
            name=_clean_name(p.FIRST, p.LAST),
            age=age,
            sex="female" if p.GENDER == "F" else "male",
            conditions=sorted(conditions.values(), key=lambda c: c.name),
            medications=sorted(medications.values(), key=lambda m: m.name),
            allergies=allergies,
            vitals=vitals,
        )
        doc.notes = write_notes(doc, enc[enc.PATIENT == p.Id], seed=zlib.crc32(p.Id.encode()))
        docs.append(doc)
    return tuple(docs)
