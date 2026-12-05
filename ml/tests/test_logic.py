"""Fast tests for the rule-based, safety-relevant pieces. No model downloads needed."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from medistore_ml.ocr.pipeline import Word, extract, parse_date, rows_from_words  # noqa: E402
from medistore_ml.schema import Condition, Medication, Note, PatientDoc, Reading  # noqa: E402
from medistore_ml.search.engine import concept_index, parse, search  # noqa: E402
from medistore_ml.summarize.model import guard  # noqa: E402
from medistore_ml.triage.redflags import check_red_flags  # noqa: E402
from medistore_ml.vocab import generic_names  # noqa: E402
from datetime import date  # noqa: E402


def test_red_flags_catch_emergencies_and_spare_routine_complaints():
    assert {f.id for f in check_red_flags("crushing chest pain and I'm sweating")} == {"cardiac"}
    assert check_red_flags("I want to kill myself")
    assert not check_red_flags("chest pain when I press on my ribs after the gym")
    assert not check_red_flags("runny nose and sneezing")


def test_drug_parsing_handles_combinations_and_codes():
    assert generic_names("Acetaminophen 325 MG / Oxycodone Hydrochloride 10 MG Oral Tablet [Percocet]") == ["acetaminophen", "oxycodone"]
    assert generic_names("NDA020800 0.3 ML Epinephrine 1 MG/ML Auto-Injector") == ["epinephrine"]


def _doc(**kw):
    base = dict(id="p1", name="Test", age=70, sex="male")
    return PatientDoc(**(base | kw))


def test_search_parses_drug_condition_vital_and_negation():
    idx = concept_index(use_embeddings=False)
    q = parse("patients on metformin with high BP", idx)
    assert q.explain() == ["latest BP ≥ 140/90", "on metformin"]
    q = parse("diabetics not on statins", idx)
    assert "not on statin" in q.explain()


def test_search_returns_evidence():
    idx = concept_index(use_embeddings=False)
    d = _doc(
        medications=[Medication(name="metformin", display="Metformin 500 MG")],
        vitals={"systolic": [Reading(date=date(2026, 1, 1), value=150)], "diastolic": [Reading(date=date(2026, 1, 1), value=85)]},
    )
    _, matches = search("patients on metformin with high BP", [d], idx)
    assert matches and "BP 150/85" in matches[0].evidence[0]


def test_guard_drops_sentences_naming_unrecorded_drugs():
    d = _doc(conditions=[Condition(name="hypertension")], medications=[Medication(name="lisinopril")], notes=[Note(date=date(2026, 1, 1), title="Visit", text="HTN on lisinopril.")])
    kept, dropped = guard("BP is controlled on lisinopril. She was also started on warfarin.", d)
    assert "lisinopril" in kept and "warfarin" not in kept and len(dropped) == 1


def test_date_parsing_survives_ocr_noise():
    assert parse_date("2O26-O4-13") == "2026-04-13"
    assert parse_date("04/13/2026") == "2026-04-13"
    assert parse_date("13 Apr 2026") == "2026-04-13"


def test_field_extraction_from_rows():
    def row(y, *ws):
        return [Word(w, 0.99, 0.1 * i, y, 0.1 * i + 0.08, y + 0.02) for i, w in enumerate(ws)]

    words = row(0.1, "Dr.", "Lena", "Chen") + row(0.2, "Name:", "Ann", "Lee", "DOB:", "1980-01-02") + row(0.3, "Rx", "Metfornin", "500", "mg", "tablet") + row(0.4, "Sig:", "Take", "1", "tablet", "daily") + row(0.5, "Qty:", "30", "Refills:", "2")
    fields, _ = extract(rows_from_words(words))
    assert fields | {} == fields
    assert fields["patient"] == "Ann Lee" and fields["dob"] == "1980-01-02"
    assert fields["drug"] == "Metformin" and fields["strength"] == "500 mg" and fields["form"] == "tablet"
    assert fields["quantity"] == 30 and fields["refills"] == 2 and fields["prescriber"] == "Dr. Lena Chen"
