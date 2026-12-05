"""
Score plain-English search against ground truth on synthetic Synthea patients.

  .venv/bin/python -m medistore_ml.search.evaluate

Systems
  * Dense retrieval baseline: embed each patient's profile and notes, return everyone
    above a similarity threshold (threshold tuned on DEV for best mean F1).
  * Parser without embeddings: exact and fuzzy concept matching only.
  * Parser with embeddings (deployed): adds pretrained-encoder concept normalisation.
Metric: set precision / recall / F1 per query, macro-averaged. An empty answer to a
query with an empty truth set counts as perfect.
"""
from __future__ import annotations

import json

import numpy as np

from ..paths import REPORTS
from ..synthea import load_patients
from .engine import DenseBaseline, concept_index, search
from .queries import DEV, STRESS, TEST


def prf(pred: set[str], truth: set[str]) -> tuple[float, float, float]:
    if not pred and not truth:
        return 1.0, 1.0, 1.0
    tp = len(pred & truth)
    p = tp / len(pred) if pred else 0.0
    r = tp / len(truth) if truth else 0.0
    f = 2 * p * r / (p + r) if p + r else 0.0
    return p, r, f


def summarise(rows: list[dict]) -> dict:
    return {k: float(np.mean([r[k] for r in rows])) for k in ("precision", "recall", "f1")} | {
        "exact_set_match": float(np.mean([r["f1"] == 1.0 for r in rows]))
    }


def main() -> None:
    patients = list(load_patients())
    print(f"{len(patients)} synthetic patients")

    def truth(f) -> set[str]:
        return {p.id for p in patients if f(p)}

    dense = DenseBaseline(patients)

    # tune the dense threshold on DEV only
    grid = np.arange(0.50, 0.86, 0.01)
    dev_f1 = []
    for t in grid:
        dev_f1.append(np.mean([prf(set(dense.search(q, t)), truth(f))[2] for q, f in DEV]))
    best_t = float(grid[int(np.argmax(dev_f1))])
    print(f"dense threshold tuned on dev: {best_t:.2f} (dev F1 {max(dev_f1):.3f})")

    systems = {
        "Dense retrieval (bge-small)": lambda q: set(dense.search(q, best_t)),
        "Parser, exact + fuzzy only": lambda q: {m.id for m in search(q, patients, concept_index(False))[1]},
        "Parser + embedding normalisation": lambda q: {m.id for m in search(q, patients, concept_index(True))[1]},
    }

    report = {"patients": len(patients), "dense_threshold": best_t, "splits": {}}
    for split, queries in (("dev", DEV), ("test", TEST), ("stress", STRESS)):
        report["splits"][split] = {}
        for name, run in systems.items():
            rows = []
            for q, f in queries:
                t = truth(f)
                p = run(q)
                pr, rc, f1 = prf(p, t)
                rows.append({"query": q, "truth": len(t), "returned": len(p), "precision": pr, "recall": rc, "f1": f1})
            agg = summarise(rows)
            nonempty = [r for r in rows if r["truth"] > 0]
            agg["f1_nonempty"] = float(np.mean([r["f1"] for r in nonempty]))
            agg["nonempty_queries"] = len(nonempty)
            report["splits"][split][name] = agg | {"per_query": rows}
            print(f"{split:6} {name:34} P {agg['precision']:.3f}  R {agg['recall']:.3f}  F1 {agg['f1']:.3f}  F1(non-empty, n={len(nonempty)}) {agg['f1_nonempty']:.3f}  exact {agg['exact_set_match']:.2f}")

    # what the deployed parser understood, for the write-up
    idx = concept_index(True)
    from .engine import parse

    report["parses"] = {q: {"constraints": parse(q, idx).explain(), "unmatched": parse(q, idx).unmatched} for q, _ in TEST + STRESS}
    for split in ("test", "stress"):
        for r in report["splits"][split]["Parser + embedding normalisation"]["per_query"]:
            if r["f1"] < 1:
                print(f"  {split} miss: {r['query']!r}  F1 {r['f1']:.2f}  truth {r['truth']} got {r['returned']}  parsed {report['parses'][r['query']]}")
    (REPORTS / "search.json").write_text(json.dumps(report, indent=2))
    print(f"Wrote {REPORTS / 'search.json'}")


if __name__ == "__main__":
    main()
