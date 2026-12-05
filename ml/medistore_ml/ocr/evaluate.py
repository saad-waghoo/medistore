"""
Field-level accuracy of prescription OCR on synthetic prescription photos.

  .venv/bin/python -m medistore_ml.ocr.evaluate

  * 200 synthetic prescriptions (150 printed, 50 handwriting-style fonts), each
    captured three ways: flat scan, phone photo, harsh phone photo.
  * Baseline: the same pretrained OCR on the raw image (no preprocessing).
  * Ablation on harsh photos: the full pipeline with one DSP step removed at a time.
Metrics: per-field exact-match accuracy after normalisation, the share of
prescriptions with every field right, and character error rate on directions.
"""
from __future__ import annotations

import json
from dataclasses import replace
from pathlib import Path

import numpy as np
from PIL import Image

from ..paths import DATA, REPORTS
from .pipeline import cer, norm, read_prescription
from .preprocess import DEFAULT, NONE, Steps
from .render import LEVELS, build_dataset

FIELDS = ["patient", "dob", "date", "drug", "strength", "form", "sig", "quantity", "refills", "prescriber"]
OUT = DATA / "ocr_eval"


def dataset() -> list[dict]:
    if (OUT / "labels.json").exists():
        return json.loads((OUT / "labels.json").read_text())
    printed = build_dataset(OUT / "printed", 150, seed=2026, handwriting_share=0.0)
    hand = build_dataset(OUT / "hand", 50, seed=2027, handwriting_share=1.0)
    rows = [r | {"dir": "printed"} for r in printed] + [r | {"dir": "hand"} for r in hand]
    (OUT / "labels.json").write_text(json.dumps(rows))
    return rows


def run(rows: list[dict], level: str, steps: Steps) -> dict:
    per_field = {f: [] for f in FIELDS}
    all_right, sig_cer, secs = [], [], []
    for r in rows:
        img = np.asarray(Image.open(OUT / r["dir"] / r["images"][level]).convert("RGB"))
        res = read_prescription(img, steps)
        ok = []
        for f in FIELDS:
            hit = norm(f, res.fields.get(f)) == norm(f, r["fields"][f])
            per_field[f].append(hit)
            ok.append(hit)
        all_right.append(all(ok))
        sig_cer.append(cer(norm("sig", res.fields.get("sig")), norm("sig", r["fields"]["sig"])))
        secs.append(res.seconds)
    return {
        "n": len(rows),
        "field_accuracy": {f: float(np.mean(v)) for f, v in per_field.items()},
        "mean_field_accuracy": float(np.mean([np.mean(v) for v in per_field.values()])),
        "all_fields_correct": float(np.mean(all_right)),
        "sig_cer": float(np.mean(sig_cer)),
        "seconds_per_image": float(np.mean(secs)),
    }


def main() -> None:
    rows = dataset()
    printed = [r for r in rows if not r["handwriting"]]
    hand = [r for r in rows if r["handwriting"]]
    print(f"{len(printed)} printed + {len(hand)} handwriting-style prescriptions")
    report: dict = {"note": "Synthetic prescriptions rendered and photographed in software; no real prescriptions.", "results": {}, "ablation_harsh_printed": {}}

    for subset_name, subset in (("printed", printed), ("handwriting", hand)):
        for level in LEVELS:
            for name, steps in (("raw (baseline)", NONE), ("preprocessed", DEFAULT)):
                key = f"{subset_name} / {level} / {name}"
                res = run(subset, level, steps)
                report["results"][key] = res
                print(f"{key:44} mean field acc {res['mean_field_accuracy']:.3f}  all-correct {res['all_fields_correct']:.3f}  sig CER {res['sig_cer']:.3f}  {res['seconds_per_image']:.2f}s")

    for step in ("localise", "flatten", "denoise", "deskew"):
        res = run(printed, "harsh", replace(DEFAULT, **{step: False}))
        report["ablation_harsh_printed"][f"without {step}"] = res
        print(f"harsh printed without {step:9} mean field acc {res['mean_field_accuracy']:.3f}  all-correct {res['all_fields_correct']:.3f}")
    res = run(printed, "harsh", replace(DEFAULT, contrast=True))
    report["ablation_harsh_printed"]["with CLAHE added back"] = res
    print(f"harsh printed with CLAHE added mean field acc {res['mean_field_accuracy']:.3f}  all-correct {res['all_fields_correct']:.3f}")
    report["pipeline_decision"] = json.loads((REPORTS / "ocr_dev_decision.json").read_text())

    (REPORTS / "ocr.json").write_text(json.dumps(report, indent=2))
    print(f"Wrote {REPORTS / 'ocr.json'}")


if __name__ == "__main__":
    main()
