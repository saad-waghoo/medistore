"""
Turn reports/*.json into reports/REPORT.md, the single page a reader should open.

  .venv/bin/python -I scripts/make_report.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
R = ROOT / "reports"


def pct(x, d=1):
    return "–" if x is None else f"{100 * x:.{d}f}%"


def load(name):
    p = R / name
    return json.loads(p.read_text()) if p.exists() else None


def triage(t) -> str:
    rows = "\n".join(
        f"| {r['model']} | {pct(r['cv_accuracy'])} | {pct(r['accuracy'])} ({pct(r['accuracy_ci95'][0], 0)}–{pct(r['accuracy_ci95'][1], 0)}) "
        f"| {r['macro_f1']:.3f} | {pct(r['top3_accuracy'])} | {pct(r.get('ood_accuracy'))} | {pct(r.get('ood2_accuracy'))} |"
        for r in t["results"]
    )
    rf = t["red_flags"]
    abst = "\n".join(f"| {a['threshold']:.2f} | {pct(a['coverage'])} | {pct(a['accuracy_when_answered'])} |" for a in t["abstention"])
    return f"""## 1. Symptom-to-specialty triage

**Task.** A patient types their symptoms; MediStore suggests which kind of doctor to book (one of {len(t['specialties'])} specialties).
It suggests a department, never a diagnosis.

**Data.** `{t['dataset']['name']}` ({t['dataset']['license']}): {t['dataset']['train']} training and {t['dataset']['test']} test
descriptions over 22 diagnoses, each mapped to a bookable specialty. Two extra hand-written test sets probe real-world phrasing:
OOD-1 ({t['ood_set']['cases']} cases) and OOD-2 ({t['ood2_set']['cases']} cases, written after model selection; the unbiased check).

| Model | 5-fold CV acc | Test acc (95% CI) | Test macro-F1 | Test top-3 | OOD-1 acc | OOD-2 acc |
|---|---|---|---|---|---|---|
{rows}

**Deployed:** {t['deployed']}. {t['selection']}

**What this shows.** Every learned model beats the majority-class baseline by roughly 80 points in-distribution, but that
benchmark flatters lexical models: TF-IDF is near-perfect on the dataset's own phrasing and drops to about half on lay
descriptions. Pretrained sentence embeddings carry over much better. The honest headline for the deployed model is its
OOD-2 accuracy, not its test accuracy. On OOD-2 the single embedding model scored higher than the deployed ensemble; with
44 cases the 95% intervals are roughly ±13 points and overlap, so this was not used to switch models after the fact. A larger
lay-language test set is the obvious next step.

**Abstention.** Low-confidence suggestions fall back to primary care (threshold {t['abstain_below']}). Measured on the in-distribution test split:

| Confidence threshold | Share answered | Accuracy when answered |
|---|---|---|
{abst}

**Emergency red flags (rules, not ML).** Sensitivity {pct(rf['sensitivity'], 0)}, specificity {pct(rf['specificity'], 0)} on
{rf['cases']} hand-written cases. These cases were used while writing the rules, so treat them as a development set.
On the dataset's test split the rules fire on {rf['flagged_in_dataset_test']} descriptions (for example severe breathlessness
with fever), which is the cautious direction to err.

![Confusion matrix](triage_confusion.png)
"""


def search(s) -> str:
    out = ["## 2. Plain-English patient search\n",
           f"**Task.** A doctor asks \"patients on metformin with high BP\" and gets matching patients from their own panel, each with the evidence that matched.\n",
           f"**Data.** {s['patients']} living synthetic patients from Synthea. Ground truth for each query is computed directly from the structured record. "
           "DEV queries were used to build and tune; TEST uses different phrasing and was only scored; STRESS was written to break the parser and was scored once without changes afterwards.\n",
           "| Split | System | Precision | Recall | F1 | F1 (non-empty truth) | Exact set match |", "|---|---|---|---|---|---|---|"]
    for split, systems in s["splits"].items():
        for name, a in systems.items():
            out.append(f"| {split} | {name} | {a['precision']:.3f} | {a['recall']:.3f} | {a['f1']:.3f} | {a['f1_nonempty']:.3f} (n={a['nonempty_queries']}) | {pct(a['exact_set_match'], 0)} |")
    misses = [r for r in s["splits"]["stress"]["Parser + embedding normalisation"]["per_query"] if r["f1"] < 1]
    out.append("\n**What this shows.** Dense retrieval cannot express thresholds, negation or conjunction, so it fails at this task. "
               "The parser solves the in-scope queries; the pretrained encoder's contribution shows on STRESS, where it lifts F1 by "
               f"{s['splits']['stress']['Parser + embedding normalisation']['f1'] - s['splits']['stress']['Parser, exact + fuzzy only']['f1']:.2f} "
               "by normalising synonyms and slang the alias lists don't spell out.\n")
    out.append("**Known failures (STRESS):**\n")
    for r in misses:
        p = s["parses"].get(r["query"], {})
        out.append(f"- \"{r['query']}\": F1 {r['f1']:.2f}; understood as {p.get('constraints')}, ignored {p.get('unmatched')}")
    out.append("\nMitigation in the product: the UI always shows how the query was interpreted and lists any words it ignored, so a misreading is visible before anyone acts on it.\n")
    return "\n".join(out)


def summary(m) -> str:
    rows = "\n".join(
        f"| {k} | {v['problem_recall']:.2f} | {v['medication_recall']:.2f} | {v['unsupported_mention_rate']:.3f} | {pct(v['summaries_with_any_unsupported'], 0)} | {v['rouge_l']:.2f} | {v['mean_seconds']:.1f}s |"
        for k, v in m["systems"].items()
    )
    return f"""## 3. Clinical history summarisation

**Task.** Summarise a patient's recent history for a doctor from their clinic notes.

**Data.** {m['patients']} synthetic Synthea patients. Synthea has no free text, so notes are generated from each patient's
structured record (varied phrasing, real-world abbreviations). Every statement in a note is true of the record, so a summary
can be checked claim by claim instead of eyeballed.

**Design.** Facts (problems, medications, allergies, latest vitals) are copied from the record, never generated. A small
instruction-tuned LLM writes only the narrative, and a guard drops any sentence naming a drug or condition the record can't support.

| System | Problem recall | Medication recall | Unsupported mention rate | Summaries with any unsupported claim | ROUGE-L vs facts | Time |
|---|---|---|---|---|---|---|
{rows}

**What this shows.** The 0.5B model invents an unsupported drug or condition in some summaries; the guard removes all of them.
The 1.5B model is more complete and made no unsupported mentions here, at about 4x the latency. Deterministic facts guarantee
coverage of problems and medications. The extractive baseline also covers problems well because the notes list them: the
language model's job is readability, and the guarantees come from the structure around it.

**Limitation.** The guard checks *which* entities a sentence names, not *how* they are related. A sentence like "her diabetes
is managed with acetaminophen" names only real entities and passes. The UI labels the narrative as AI-assisted and asks the
clinician to check it against the record.
"""


def ocr(o) -> str:
    res = o["results"]
    rows = "\n".join(
        f"| {k.split(' / ')[0]} | {k.split(' / ')[1]} | {k.split(' / ')[2]} | {pct(v['mean_field_accuracy'])} | {pct(v['all_fields_correct'])} | {v['sig_cer']:.3f} | {v['seconds_per_image']:.2f}s |"
        for k, v in res.items()
    )
    full = res["printed / harsh / preprocessed"]["mean_field_accuracy"]
    abl = "\n".join(f"| {k} | {pct(v['mean_field_accuracy'])} | {100 * (v['mean_field_accuracy'] - full):+.1f} pts |" for k, v in o["ablation_harsh_printed"].items())
    fields = res["printed / phone / preprocessed"]["field_accuracy"]
    per_field = " ".join(f"{k} {pct(v, 0)}," for k, v in fields.items()).rstrip(",")
    return f"""## 4. Prescription OCR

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
{rows}

Per field, printed phone photos after preprocessing: {per_field}.

**Ablation (harsh printed photos, full pipeline = {pct(full)}):**

| Removed step | Mean field accuracy | Change |
|---|---|---|
{abl}

**Pipeline decision.** An earlier version also applied CLAHE contrast enhancement. A first test run suggested it hurt, so
the question was settled on a separate development set (60 new prescriptions, different seed): without CLAHE, harsh-photo
field accuracy was {pct(o['pipeline_decision']['results']['harsh without CLAHE'])} vs {pct(o['pipeline_decision']['results']['harsh with CLAHE'])} with it,
and phone photos were unchanged. CLAHE was dropped; the numbers above are from a fresh run of the final pipeline.

**What this shows.** On phone photos, preprocessing takes field accuracy from the raw-image baseline to near the clean-scan
ceiling. On harsh photos it helps a lot but doesn't close the gap. Handwriting-style fonts are harder throughout, and real
handwriting would be harder still: these are fonts, not people. Every extracted field is shown to a person to confirm.
"""


def main() -> None:
    parts = ["# MediStore ML: evaluation report\n",
             "All data is public or synthetic. No real patient records were used to build, tune or evaluate anything here.\n"]
    for name, fn in (("triage.json", triage), ("search.json", search), ("summarize.json", summary), ("ocr.json", ocr)):
        d = load(name)
        parts.append(fn(d) if d else f"_{name} not generated yet._\n")
    (R / "REPORT.md").write_text("\n".join(parts))
    print(f"Wrote {R / 'REPORT.md'}")


if __name__ == "__main__":
    sys.exit(main())
