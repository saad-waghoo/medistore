# MediStore ML

Four machine-learning features for MediStore, each evaluated against a baseline on public or synthetic data.
**No real patient records are used anywhere.** The full results are in [reports/REPORT.md](reports/REPORT.md).

| Feature | Who uses it | Model | Headline result |
|---|---|---|---|
| Symptom-to-specialty triage | Patients booking a visit | TF-IDF + bge-small ensemble, plus rule-based emergency red flags | 98.1% test accuracy vs 18.4% majority baseline; 68.2% on fresh lay-language phrasing |
| Plain-English patient search | Doctors | Constraint parser with pretrained-encoder concept normalisation | F1 1.00 on held-out queries vs 0.26 for dense retrieval; 0.75 on a deliberately adversarial set |
| History summarisation | Doctors | Qwen2.5-1.5B-Instruct narrative + record-derived facts + hallucination guard | 1.00 problem and medication recall, 0 unsupported mentions across 40 patients |
| Prescription OCR | Doctors, pharmacists | DSP preprocessing + docTR (DBNet + CRNN) + field extraction | Phone photos: 85.6% → 99.9% field accuracy with preprocessing; harsh photos 50.6% → 78.9% |

## Data

| Dataset | Use | Licence |
|---|---|---|
| [Synthea](https://github.com/synthetichealth/synthea) sample (CSV, ~100 patients) | Search, summarisation, demo patients | Apache-2.0, fully synthetic |
| [gretelai/symptom_to_diagnosis](https://huggingface.co/datasets/gretelai/symptom_to_diagnosis) | Triage training and test | Apache-2.0 |
| Hand-written lay-language symptom sets (`medistore_ml/triage/ood*_cases.json`) | Out-of-distribution triage tests | Written for this project |
| Rendered prescription images (`medistore_ml/ocr/render.py`) | OCR evaluation | Generated; no real prescriptions |

## Setup

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -I scripts/download_data.py
```

## Reproduce every number

```bash
.venv/bin/python -I -m medistore_ml.triage.train        # ~10 min, trains and selects the triage model
.venv/bin/python -I -m medistore_ml.search.evaluate     # ~1 min
.venv/bin/python -I -m medistore_ml.summarize.evaluate  # ~15 min on Apple silicon, downloads ~4 GB of models
.venv/bin/python -I -m medistore_ml.ocr.evaluate        # ~25 min
.venv/bin/python -I scripts/make_report.py              # writes reports/REPORT.md
.venv/bin/python -m pytest -q tests                     # fast rule tests, no downloads
```

Seeds are fixed. Model downloads come from Hugging Face (BAAI/bge-small-en-v1.5, distilbert-base-uncased,
Qwen/Qwen2.5-0.5B/1.5B-Instruct) and docTR's model store. Prescription rendering uses system fonts; on macOS it
matches the reported numbers, elsewhere it falls back to DejaVu.

## Serving

```bash
ML_SERVICE_TOKEN=<32+ random chars> .venv/bin/uvicorn medistore_ml.service:app --host 127.0.0.1 --port 8000
```

The service is internal. The MediStore API is its only client: it authenticates users, checks chart access, sends
only what each feature needs (search payloads carry no names; a doctor's search only includes their own patients),
and writes the audit log. The service authenticates the API with a shared token, keeps nothing, logs no bodies,
and refuses oversized or malformed images. Set `ML_SERVICE_URL` and `ML_SERVICE_TOKEN` on the API to switch the
features on; without them they answer 503 and the rest of MediStore works normally.

## Layout

```
medistore_ml/
  schema.py           PatientDoc: the one patient shape every feature reads
  vocab.py            drug classes and clinical aliases ("blood thinners" -> anticoagulant)
  synthea.py notes.py load Synthea, write synthetic clinic notes from the structured record
  triage/             specialty mapping, red-flag rules, training + evaluation, OOD test sets
  search/             query parser and executor, dense baseline, DEV/TEST/STRESS queries
  summarize/          facts, LLM narrative, hallucination guard, evaluation
  ocr/                prescription renderer and capture simulator, DSP preprocessing, OCR + extraction
  service.py          FastAPI service used by the MediStore API
```

## Limits

- The symptom dataset is small and partly templated; in-distribution accuracy overstates real-world performance. Use the OOD numbers.
- The drug-class and alias tables are hand-curated and small. A production system would use RxNorm/ATC and SNOMED CT.
- The summary guard checks entities, not relations; see the report.
- OCR handwriting results come from handwriting-style fonts, not real handwriting.
- None of this is a medical device. Every output is a suggestion a person confirms.
