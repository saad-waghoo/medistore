"""
Export Synthea patients for the MediStore demo seed.

  .venv/bin/python -I scripts/export_demo_patients.py

Writes apps/api/scripts/synthea-demo.json. Dates are stored as "days before the
dataset's last encounter", so the seed can place them relative to today and the
demo never goes stale. Everything here is synthetic.
"""
import json
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import pandas as pd  # noqa: E402

from medistore_ml.paths import DATA  # noqa: E402
from medistore_ml.synthea import load_patients, reference_date  # noqa: E402

OUT = ROOT.parent / "apps" / "api" / "scripts" / "synthea-demo.json"
N = 60
KEEP_VITALS = {"systolic": 10, "diastolic": 10, "glucose": 8, "weight": 8, "heart_rate": 8}


def strength(display: str) -> str:
    m = re.search(r"(\d+(?:\.\d+)?)\s*(MG|MCG|UNT/ML|MG/ML)", display, re.I)
    return f"{m.group(1)} {m.group(2).lower().replace('unt/ml', 'units/mL')}" if m else "as directed"


def form(display: str) -> str:
    d = display.lower()
    for f in ("inhaler", "capsule", "tablet", "injection", "patch", "cream", "drops", "solution"):
        if f in d or (f == "inhaler" and "inhal" in d) or (f == "patch" and "transdermal" in d):
            return {"solution": "liquid", "patch": "other"}.get(f, f)
    return "other"


def main() -> None:
    ref = reference_date()
    births = pd.read_csv(DATA / "synthea" / "patients.csv", usecols=["Id", "BIRTHDATE"]).set_index("Id").BIRTHDATE.to_dict()
    pool = [p for p in load_patients() if p.active_conditions and p.notes and 18 <= (p.age or 0) <= 95]
    random.Random(42).shuffle(pool)
    days = lambda d: (ref - d).days
    out = []
    for p in pool[:N]:
        vitals = {}
        for k, n in KEEP_VITALS.items():
            vitals[k] = [{"daysAgo": days(r.date), "value": r.value} for r in (p.vitals.get(k) or [])[-n:]]
        out.append(
            {
                "name": p.name,
                "sex": p.sex,
                "birthDate": births[p.id],
                "conditions": p.active_conditions,
                "allergies": p.allergies,
                "medications": [
                    {"name": m.name.capitalize(), "strength": strength(m.display), "form": form(m.display), "daysAgo": days(m.start) if m.start else 30}
                    for m in p.medications
                    if m.active
                ],
                "vitals": vitals,
                "notes": [{"daysAgo": days(n.date), "title": n.title, "text": n.text} for n in p.notes[-4:]],
            }
        )
    OUT.write_text(json.dumps({"source": "Synthea sample data (synthetic), github.com/synthetichealth/synthea", "patients": out}, indent=1))
    print(f"Wrote {len(out)} synthetic patients to {OUT} ({OUT.stat().st_size / 1e3:.0f} kB)")


if __name__ == "__main__":
    main()
