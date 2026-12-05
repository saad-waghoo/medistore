"""
Evaluation queries with ground truth computed directly from the structured record.

DEV queries were used while building the parser and to tune thresholds.
TEST queries use different phrasing and concepts and were only ever scored.
Definitions:  "high BP" = latest systolic >= 140 or latest diastolic >= 90.
              "high blood sugar" = latest glucose >= 126 mg/dL.
"""
from __future__ import annotations

from typing import Callable

from ..schema import PatientDoc
from ..vocab import classes_of

Truth = Callable[[PatientDoc], bool]


def on(g: str) -> Truth:
    return lambda d: g in d.active_medications


def on_class(c: str) -> Truth:
    return lambda d: any(c in classes_of(m) for m in d.active_medications)


def has(c: str) -> Truth:
    return lambda d: c in d.active_conditions


def latest(d: PatientDoc, k: str) -> float | None:
    return d.latest(k)


def high_bp(d: PatientDoc) -> bool:
    s, dia = latest(d, "systolic"), latest(d, "diastolic")
    return s is not None and dia is not None and (s >= 140 or dia >= 90)


def all_(*fs: Truth) -> Truth:
    return lambda d: all(f(d) for f in fs)


def any_(*fs: Truth) -> Truth:
    return lambda d: any(f(d) for f in fs)


def not_(f: Truth) -> Truth:
    return lambda d: not f(d)


female = lambda d: d.sex == "female"
male = lambda d: d.sex == "male"
age = lambda op, n: (lambda d: d.age is not None and {">": d.age > n, ">=": d.age >= n, "<": d.age < n}[op])
vital = lambda k, op, n: (lambda d: latest(d, k) is not None and (latest(d, k) >= n if op == ">=" else latest(d, k) < n))

DEV: list[tuple[str, Truth]] = [
    ("patients on metformin", on("metformin")),
    ("diabetics with high BP", all_(has("diabetes"), high_bp)),
    ("who is taking lisinopril", on("lisinopril")),
    ("patients with hypertension on amlodipine", all_(has("hypertension"), on("amlodipine"))),
    ("obese women", all_(has("obesity"), female)),
    ("patients over 65 with heart disease", all_(age(">", 65), has("heart disease"))),
    ("anyone on opioids", on_class("opioid")),
    ("patients on statins without diabetes", all_(on_class("statin"), not_(has("diabetes")))),
    ("kids with asthma", all_(age("<", 18), has("asthma"))),
    ("patients with chronic kidney disease", has("chronic kidney disease")),
    ("people with anemia", has("anemia")),
    ("patients on blood pressure meds with BP above goal", all_(on_class("blood pressure medication"), high_bp)),
    ("men with prediabetes", all_(male, has("prediabetes"))),
    ("patients with glucose over 120", vital("glucose", ">=", 120)),
    ("patients taking clopidogrel and nitroglycerin", all_(on("clopidogrel"), on("nitroglycerin"))),
    ("patients with osteoarthritis on naproxen", all_(has("osteoarthritis"), on("naproxen"))),
    ("hypertensive patients not on any blood pressure medication", all_(has("hypertension"), not_(on_class("blood pressure medication")))),
    ("patients with high cholesterol", has("hyperlipidemia")),
    ("patients on insulin", on_class("insulin")),
    ("elderly patients with chronic pain", all_(age(">=", 65), has("chronic pain"))),
]

TEST: list[tuple[str, Truth]] = [
    ("patients on metformin with high BP", all_(on("metformin"), high_bp)),
    ("show me everyone with type 2 diabetes", has("diabetes")),
    ("people taking blood thinners", on_class("anticoagulant")),
    ("HTN patients with uncontrolled blood pressure", all_(has("hypertension"), high_bp)),
    ("females over 50 on simvastatin", all_(female, age(">", 50), on("simvastatin"))),
    ("pts with CKD", has("chronic kidney disease")),
    ("patients prescribed hydrochlorothiazide", on("hydrochlorothiazide")),
    ("obese patients with prediabetes", all_(has("obesity"), has("prediabetes"))),
    ("anyone on painkillers", on_class("painkiller")),
    ("patients with coronary artery disease taking metoprolol", all_(has("heart disease"), on("metoprolol"))),
    ("patients with anaemia under 30", all_(has("anemia"), age("<", 30))),
    ("diabetic men", all_(has("diabetes"), male)),
    ("patients on ACE inhibitors", on_class("ace inhibitor")),
    ("people with arthritis", has("osteoarthritis")),
    ("patients on narcotics", on_class("opioid")),
    ("men over 60 with elevated BP", all_(male, age(">", 60), high_bp)),
    ("patients with sinus infections", has("sinusitis")),
    ("patients with systolic over 150", vital("systolic", ">=", 150)),
    ("diabetics not on metformin", all_(has("diabetes"), not_(on("metformin")))),
    ("patients taking amlodipine or lisinopril", any_(on("amlodipine"), on("lisinopril"))),
    ("patients with high blood sugar", vital("glucose", ">=", 126)),
    ("women on birth control", all_(female, on_class("contraceptive"))),
    ("patients on metfromin", on("metformin")),
    ("seniors taking antihistamines", all_(age(">=", 65), on_class("antihistamine"))),
]

# STRESS queries: deliberately harder phrasing, written to find the parser's limits.
# Scored once and reported as-is; the parser was not changed after seeing them.
STRESS: list[tuple[str, Truth]] = [
    ("folks whose blood pressure is through the roof", high_bp),
    ("anyone on something for cholesterol", on_class("cholesterol medication")),
    ("patients with sugar problems", has("diabetes")),
    ("ppl on metformn w/ bp > 140", all_(on("metformin"), vital("systolic", ">=", 140))),
    ("who's prescribed a statin and has CAD", all_(on_class("statin"), has("heart disease"))),
    ("patients aged 40 to 60", all_(age(">=", 40), lambda d: d.age is not None and d.age <= 60)),
    ("non-diabetic patients on amlodipine", all_(not_(has("diabetes")), on("amlodipine"))),
    ("patients whose last BP was high", high_bp),
    ("overweight women on simvastatin", all_(has("obesity"), female, on("simvastatin"))),
    ("hypertensives", has("hypertension")),
    ("patients with kidney problems", has("chronic kidney disease")),
    ("patients with a heart condition", any_(has("heart disease"), has("heart failure"), has("atrial fibrillation"))),
    ("on both clopidogrel and simvastatin", all_(on("clopidogrel"), on("simvastatin"))),
    ("patients on hctz", on("hydrochlorothiazide")),
    ("people who take tylenol", on("acetaminophen")),
    ("anemic females", all_(has("anemia"), female)),
    ("patients with obesity but no prediabetes", all_(has("obesity"), not_(has("prediabetes")))),
    ("people over sixty with htn", all_(age(">", 60), has("hypertension"))),
]
