# MediStore ML: evaluation report

All data is public or synthetic. No real patient records were used to build, tune or evaluate anything here.

## 1. Symptom-to-specialty triage

**Task.** A patient types their symptoms; MediStore suggests which kind of doctor to book (one of 11 specialties).
It suggests a department, never a diagnosis.

**Data.** `gretelai/symptom_to_diagnosis` (Apache-2.0): 853 training and 212 test
descriptions over 22 diagnoses, each mapped to a bookable specialty. Two extra hand-written test sets probe real-world phrasing:
OOD-1 (55 cases) and OOD-2 (44 cases, written after model selection; the unbiased check).

| Model | 5-fold CV acc | Test acc (95% CI) | Test macro-F1 | Test top-3 | OOD-1 acc | OOD-2 acc |
|---|---|---|---|---|---|---|
| Majority class | 18.5% | 18.4% (14%–24%) | 0.028 | 36.3% | 9.1% | 9.1% |
| TF-IDF + LR (specialty) | 95.8% | 97.2% (95%–99%) | 0.970 | 99.5% | 52.7% | 50.0% |
| TF-IDF + LR (diagnosis → specialty) | 96.5% | 98.1% (96%–100%) | 0.972 | 99.5% | 58.2% | 50.0% |
| bge-small-en-v1.5 + LR (specialty) | 92.1% | 94.8% (92%–98%) | 0.947 | 100.0% | 81.8% | 68.2% |
| bge-small-en-v1.5 + LR (diagnosis → specialty) | 94.1% | 94.8% (92%–98%) | 0.943 | 100.0% | 76.4% | 75.0% |
| Ensemble: TF-IDF + bge-small (diagnosis → specialty) | 96.8% | 98.1% (96%–100%) | 0.982 | 100.0% | 74.5% | 68.2% |
| DistilBERT fine-tuned (diagnosis → specialty) | 94.4% | 96.7% (94%–99%) | 0.961 | 100.0% | 60.0% | 50.0% |

**Deployed:** Ensemble: TF-IDF + bge-small (diagnosis → specialty). Highest 5-fold CV accuracy on the training split. A cheaper-model tie-break was removed after OOD-1 showed it deployed a brittle model; see ood2 for the unbiased estimate.

**What this shows.** Every learned model beats the majority-class baseline by roughly 80 points in-distribution, but that
benchmark flatters lexical models: TF-IDF is near-perfect on the dataset's own phrasing and drops to about half on lay
descriptions. Pretrained sentence embeddings carry over much better. The honest headline for the deployed model is its
OOD-2 accuracy, not its test accuracy. On OOD-2 the single embedding model scored higher than the deployed ensemble; with
44 cases the 95% intervals are roughly ±13 points and overlap, so this was not used to switch models after the fact. A larger
lay-language test set is the obvious next step.

**Abstention.** Low-confidence suggestions fall back to primary care (threshold 0.45). Measured on the in-distribution test split:

| Confidence threshold | Share answered | Accuracy when answered |
|---|---|---|
| 0.00 | 100.0% | 98.1% |
| 0.30 | 99.1% | 99.0% |
| 0.45 | 95.8% | 99.0% |
| 0.60 | 84.9% | 100.0% |
| 0.75 | 65.1% | 100.0% |

**Emergency red flags (rules, not ML).** Sensitivity 100%, specificity 100% on
44 hand-written cases. These cases were used while writing the rules, so treat them as a development set.
On the dataset's test split the rules fire on 3 descriptions (for example severe breathlessness
with fever), which is the cautious direction to err.

![Confusion matrix](triage_confusion.png)

## 2. Plain-English patient search

**Task.** A doctor asks "patients on metformin with high BP" and gets matching patients from their own panel, each with the evidence that matched.

**Data.** 100 living synthetic patients from Synthea. Ground truth for each query is computed directly from the structured record. DEV queries were used to build and tune; TEST uses different phrasing and was only scored; STRESS was written to break the parser and was scored once without changes afterwards.

| Split | System | Precision | Recall | F1 | F1 (non-empty truth) | Exact set match |
|---|---|---|---|---|---|---|
| dev | Dense retrieval (bge-small) | 0.467 | 0.514 | 0.435 | 0.406 (n=19) | 10% |
| dev | Parser, exact + fuzzy only | 0.922 | 0.950 | 0.931 | 0.980 (n=19) | 90% |
| dev | Parser + embedding normalisation | 1.000 | 1.000 | 1.000 | 1.000 (n=19) | 100% |
| test | Dense retrieval (bge-small) | 0.370 | 0.330 | 0.261 | 0.240 (n=22) | 4% |
| test | Parser, exact + fuzzy only | 1.000 | 1.000 | 1.000 | 1.000 (n=22) | 100% |
| test | Parser + embedding normalisation | 1.000 | 1.000 | 1.000 | 1.000 (n=22) | 100% |
| stress | Dense retrieval (bge-small) | 0.360 | 0.227 | 0.222 | 0.235 (n=17) | 0% |
| stress | Parser, exact + fuzzy only | 0.492 | 0.556 | 0.510 | 0.481 (n=17) | 44% |
| stress | Parser + embedding normalisation | 0.740 | 0.778 | 0.749 | 0.735 (n=17) | 72% |

**What this shows.** Dense retrieval cannot express thresholds, negation or conjunction, so it fails at this task. The parser solves the in-scope queries; the pretrained encoder's contribution shows on STRESS, where it lifts F1 by 0.24 by normalising synonyms and slang the alias lists don't spell out.

**Known failures (STRESS):**

- "folks whose blood pressure is through the roof": F1 0.00; understood as [], ignored ['folks blood pressure through roof']
- "patients aged 40 to 60": F1 0.00; understood as [], ignored ['aged 40 to 60']
- "non-diabetic patients on amlodipine": F1 0.00; understood as ['diabetes', 'on amlodipine'], ignored []
- "patients on hctz": F1 0.00; understood as [], ignored ['hctz']
- "people over sixty with htn": F1 0.49; understood as ['hypertension'], ignored ['over sixty']

Mitigation in the product: the UI always shows how the query was interpreted and lists any words it ignored, so a misreading is visible before anyone acts on it.

## 3. Clinical history summarisation

**Task.** Summarise a patient's recent history for a doctor from their clinic notes.

**Data.** 40 synthetic Synthea patients. Synthea has no free text, so notes are generated from each patient's
structured record (varied phrasing, real-world abbreviations). Every statement in a note is true of the record, so a summary
can be checked claim by claim instead of eyeballed.

**Design.** Facts (problems, medications, allergies, latest vitals) are copied from the record, never generated. A small
instruction-tuned LLM writes only the narrative, and a guard drops any sentence naming a drug or condition the record can't support.

| System | Problem recall | Medication recall | Unsupported mention rate | Summaries with any unsupported claim | ROUGE-L vs facts | Time |
|---|---|---|---|---|---|---|
| Extractive baseline (lead sentences) | 0.96 | 0.59 | 0.000 | 0% | 0.19 | 0.0s |
| Qwen2.5-0.5B-Instruct, notes only | 0.63 | 0.65 | 0.009 | 5% | 0.14 | 2.1s |
| Qwen2.5-0.5B-Instruct + guard | 0.61 | 0.65 | 0.000 | 0% | 0.14 | 2.1s |
| Qwen2.5-0.5B-Instruct + guard + facts (deployed) | 1.00 | 1.00 | 0.000 | 0% | 0.65 | 2.1s |
| Qwen2.5-1.5B-Instruct, notes only | 0.88 | 0.76 | 0.000 | 0% | 0.18 | 8.0s |
| Qwen2.5-1.5B-Instruct + guard | 0.88 | 0.76 | 0.000 | 0% | 0.18 | 8.0s |
| Qwen2.5-1.5B-Instruct + guard + facts (deployed) | 1.00 | 1.00 | 0.000 | 0% | 0.49 | 8.0s |

**What this shows.** The 0.5B model invents an unsupported drug or condition in some summaries; the guard removes all of them.
The 1.5B model is more complete and made no unsupported mentions here, at about 4x the latency. Deterministic facts guarantee
coverage of problems and medications. The extractive baseline also covers problems well because the notes list them: the
language model's job is readability, and the guarantees come from the structure around it.

**Limitation.** The guard checks *which* entities a sentence names, not *how* they are related. A sentence like "her diabetes
is managed with acetaminophen" names only real entities and passes. The UI labels the narrative as AI-assisted and asks the
clinician to check it against the record.

## 4. Prescription OCR

**Task.** Photograph a paper prescription; get structured fields (patient, date of birth, date, drug, strength, form,
directions, quantity, refills, prescriber).

**Data.** There is no public, labelled set of prescription photos (and real ones are patient data), so prescriptions are
rendered synthetically with varied layouts, fonts (including handwriting-style), values and date formats, then "photographed"
in software: perspective, rotation, uneven light, hard shadows, defocus or motion blur, sensor noise, downscaling and JPEG.

**Pipeline.** Classical image processing (page localisation by contour detection and homography, flat-field illumination
correction, non-local-means denoising, projection-profile deskew) → pretrained docTR OCR (DBNet detector + CRNN
recogniser) → row reconstruction from word boxes → label-anchored field extraction with fuzzy drug-name matching.

| Script | Capture | Input | Mean field accuracy | All fields correct | Directions CER | Time |
|---|---|---|---|---|---|---|
| printed | scan | raw (baseline) | 99.9% | 99.3% | 0.000 | 0.19s |
| printed | scan | preprocessed | 99.9% | 99.3% | 0.000 | 0.39s |
| printed | phone | raw (baseline) | 85.6% | 48.0% | 0.226 | 0.18s |
| printed | phone | preprocessed | 99.9% | 98.7% | 0.000 | 0.33s |
| printed | harsh | raw (baseline) | 50.6% | 9.3% | 0.557 | 0.18s |
| printed | harsh | preprocessed | 78.9% | 33.3% | 0.160 | 0.28s |
| handwriting | scan | raw (baseline) | 96.2% | 70.0% | 0.015 | 0.18s |
| handwriting | scan | preprocessed | 95.2% | 68.0% | 0.015 | 0.39s |
| handwriting | phone | raw (baseline) | 86.8% | 42.0% | 0.173 | 0.18s |
| handwriting | phone | preprocessed | 96.6% | 72.0% | 0.015 | 0.32s |
| handwriting | harsh | raw (baseline) | 48.8% | 6.0% | 0.662 | 0.18s |
| handwriting | harsh | preprocessed | 69.6% | 28.0% | 0.250 | 0.28s |

Per field, printed phone photos after preprocessing: patient 100%, dob 99%, date 99%, drug 100%, strength 100%, form 100%, sig 100%, quantity 100%, refills 100%, prescriber 100%.

**Ablation (harsh printed photos, full pipeline = 78.9%):**

| Removed step | Mean field accuracy | Change |
|---|---|---|
| without localise | 70.7% | -8.2 pts |
| without flatten | 57.4% | -21.5 pts |
| without denoise | 75.0% | -3.9 pts |
| without deskew | 77.0% | -1.9 pts |
| with CLAHE added back | 72.3% | -6.6 pts |

**Pipeline decision.** An earlier version also applied CLAHE contrast enhancement. A first test run suggested it hurt, so
the question was settled on a separate development set (60 new prescriptions, different seed): without CLAHE, harsh-photo
field accuracy was 85.3% vs 78.2% with it,
and phone photos were unchanged. CLAHE was dropped; the numbers above are from a fresh run of the final pipeline.

**What this shows.** On phone photos, preprocessing takes field accuracy from the raw-image baseline to near the clean-scan
ceiling. On harsh photos it helps a lot but doesn't close the gap. Handwriting-style fonts are harder throughout, and real
handwriting would be harder still: these are fonts, not people. Every extracted field is shown to a person to confirm.
