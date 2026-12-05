"""
Fetch the public datasets MediStore's ML features are built and evaluated on.
Nothing here is real patient data.

  Synthea sample (CSV)       synthetic patients        Apache-2.0  synthetichealth.github.io
  gretelai/symptom_to_diagnosis  symptom descriptions  Apache-2.0  huggingface.co

Run:  .venv/bin/python scripts/download_data.py
"""
from __future__ import annotations

import hashlib
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"

SOURCES = {
    "synthea": "https://synthetichealth.github.io/synthea-sample-data/downloads/latest/synthea_sample_data_csv_latest.zip",
    "symptoms_train": "https://huggingface.co/datasets/gretelai/symptom_to_diagnosis/resolve/main/train.jsonl",
    "symptoms_test": "https://huggingface.co/datasets/gretelai/symptom_to_diagnosis/resolve/main/test.jsonl",
}


def fetch(url: str, dest: Path) -> Path:
    if dest.exists():
        print(f"  have {dest.relative_to(DATA)}")
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    print(f"  get  {url}")
    req = urllib.request.Request(url, headers={"User-Agent": "medistore-ml-data/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        f.write(r.read())
    sha = hashlib.sha256(dest.read_bytes()).hexdigest()[:16]
    print(f"       {dest.stat().st_size / 1e6:.1f} MB  sha256:{sha}")
    return dest


def main() -> None:
    print("Synthea synthetic patients")
    z = fetch(SOURCES["synthea"], DATA / "raw" / "synthea_csv.zip")
    out = DATA / "synthea"
    if not out.exists():
        with zipfile.ZipFile(z) as zf:
            # Guard against path traversal in archive member names.
            for m in zf.namelist():
                if m.startswith("/") or ".." in Path(m).parts:
                    sys.exit(f"refusing suspicious archive member: {m}")
            zf.extractall(out)
    csvs = sorted(p.name for p in out.rglob("*.csv"))
    print(f"  {len(csvs)} tables: {', '.join(csvs)}")

    print("Symptom descriptions")
    for split in ("train", "test"):
        p = fetch(SOURCES[f"symptoms_{split}"], DATA / "symptoms" / f"{split}.jsonl")
        rows = [json.loads(line) for line in p.read_text().splitlines() if line.strip()]
        print(f"  {split}: {len(rows)} rows, fields {sorted(rows[0])}")


if __name__ == "__main__":
    main()
