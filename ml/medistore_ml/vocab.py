"""
Clinical vocabulary: drug classes and plain-English aliases.

This is the knowledge a clinician carries in their head ("blood thinners" means
anticoagulants, "sugar" means diabetes). It's illustrative, hand-curated and
small; a production system would use RxNorm/ATC and SNOMED CT hierarchies.
"""
from __future__ import annotations

import re

# generic name -> classes it belongs to
DRUG_CLASSES: dict[str, list[str]] = {
    "metformin": ["biguanide", "diabetes medication"],
    "insulin": ["insulin", "diabetes medication"],
    "glipizide": ["sulfonylurea", "diabetes medication"],
    "liraglutide": ["glp-1 agonist", "diabetes medication"],
    "lisinopril": ["ace inhibitor", "blood pressure medication"],
    "enalapril": ["ace inhibitor", "blood pressure medication"],
    "ramipril": ["ace inhibitor", "blood pressure medication"],
    "losartan": ["angiotensin receptor blocker", "blood pressure medication"],
    "amlodipine": ["calcium channel blocker", "blood pressure medication"],
    "hydrochlorothiazide": ["thiazide diuretic", "diuretic", "blood pressure medication"],
    "furosemide": ["loop diuretic", "diuretic"],
    "metoprolol": ["beta blocker", "blood pressure medication"],
    "atenolol": ["beta blocker", "blood pressure medication"],
    "simvastatin": ["statin", "cholesterol medication"],
    "atorvastatin": ["statin", "cholesterol medication"],
    "rosuvastatin": ["statin", "cholesterol medication"],
    "warfarin": ["anticoagulant"],
    "apixaban": ["anticoagulant"],
    "rivaroxaban": ["anticoagulant"],
    "heparin": ["anticoagulant"],
    "clopidogrel": ["antiplatelet"],
    "aspirin": ["antiplatelet", "nsaid", "painkiller"],
    "nitroglycerin": ["nitrate", "angina medication"],
    "acetaminophen": ["analgesic", "painkiller"],
    "ibuprofen": ["nsaid", "painkiller"],
    "naproxen": ["nsaid", "painkiller"],
    "oxycodone": ["opioid", "painkiller"],
    "hydrocodone": ["opioid", "painkiller"],
    "fentanyl": ["opioid", "painkiller"],
    "codeine": ["opioid", "painkiller"],
    "tramadol": ["opioid", "painkiller"],
    "morphine": ["opioid", "painkiller"],
    "meperidine": ["opioid", "painkiller"],
    "albuterol": ["bronchodilator", "inhaler", "asthma medication"],
    "fluticasone": ["inhaled steroid", "inhaler", "asthma medication"],
    "budesonide": ["inhaled steroid", "inhaler", "asthma medication"],
    "salmeterol": ["bronchodilator", "inhaler", "asthma medication"],
    "prednisone": ["steroid"],
    "amoxicillin": ["penicillin", "antibiotic"],
    "penicillin": ["penicillin", "antibiotic"],
    "ampicillin": ["penicillin", "antibiotic"],
    "cefuroxime": ["cephalosporin", "antibiotic"],
    "cephalexin": ["cephalosporin", "antibiotic"],
    "azithromycin": ["macrolide", "antibiotic"],
    "doxycycline": ["tetracycline", "antibiotic"],
    "ciprofloxacin": ["fluoroquinolone", "antibiotic"],
    "nitrofurantoin": ["antibiotic"],
    "epoetin": ["erythropoiesis stimulating agent", "anemia medication"],
    "tacrolimus": ["immunosuppressant"],
    "cisplatin": ["chemotherapy"],
    "paclitaxel": ["chemotherapy"],
    "carboplatin": ["chemotherapy"],
    "alendronic": ["bisphosphonate", "osteoporosis medication"],
    "ethinyl": ["contraceptive"],
    "levonorgestrel": ["contraceptive"],
    "norethindrone": ["contraceptive"],
    "medroxyprogesterone": ["contraceptive"],
    "drospirenone": ["contraceptive"],
    "etonogestrel": ["contraceptive"],
    "sertraline": ["ssri", "antidepressant"],
    "fluoxetine": ["ssri", "antidepressant"],
    "citalopram": ["ssri", "antidepressant"],
    "levothyroxine": ["thyroid hormone"],
    "omeprazole": ["proton pump inhibitor", "acid reflux medication"],
    "loratadine": ["antihistamine", "allergy medication"],
    "fexofenadine": ["antihistamine", "allergy medication"],
    "cetirizine": ["antihistamine", "allergy medication"],
    "epinephrine": ["epinephrine auto-injector", "allergy medication"],
    "ferrous": ["iron supplement"],
    "sodium": [],
}

CLASS_ALIASES: dict[str, list[str]] = {
    "anticoagulant": ["blood thinner", "blood thinners", "anticoagulants", "anticoagulation"],
    "statin": ["statins", "cholesterol pill"],
    "cholesterol medication": ["cholesterol meds", "lipid lowering"],
    "opioid": ["opioids", "opiates", "narcotics", "narcotic painkillers"],
    "nsaid": ["nsaids", "anti-inflammatories", "anti inflammatory"],
    "painkiller": ["pain medication", "pain meds", "analgesics", "pain relief"],
    "blood pressure medication": ["bp meds", "blood pressure meds", "antihypertensives", "antihypertensive"],
    "diabetes medication": ["diabetes meds", "diabetic medication", "glucose lowering"],
    "insulin": ["on insulin", "insulin dependent"],
    "ace inhibitor": ["ace inhibitors", "acei"],
    "chemotherapy": ["chemo"],
    "contraceptive": ["birth control", "the pill", "contraception", "contraceptives"],
    "antibiotic": ["antibiotics", "abx"],
    "inhaler": ["inhalers", "puffer"],
    "diuretic": ["water pill", "water pills", "diuretics"],
    "immunosuppressant": ["immunosuppressants", "anti-rejection"],
    "antidepressant": ["antidepressants"],
    "antihistamine": ["antihistamines", "hay fever tablets"],
    "antiplatelet": ["antiplatelets"],
    "iron supplement": ["iron tablets", "iron"],
}

# canonical condition -> aliases a clinician or patient might type
CONDITION_ALIASES: dict[str, list[str]] = {
    # "high BP" means a high *reading* and is handled as a vital-sign constraint, not here.
    "hypertension": ["htn", "hypertensive", "essential hypertension", "hypertension diagnosis"],
    "diabetes": ["diabetic", "diabetics", "t2dm", "type 2 diabetes", "diabetes mellitus", "sugar diabetes", "dm"],
    "prediabetes": ["pre-diabetes", "pre diabetic", "borderline diabetes", "impaired glucose"],
    "obesity": ["obese", "bmi 30+", "overweight"],
    "asthma": ["asthmatic", "asthmatics"],
    "copd": ["chronic obstructive pulmonary disease", "emphysema", "chronic bronchitis"],
    "chronic kidney disease": ["ckd", "kidney disease", "renal disease", "renal impairment", "kidney failure", "end stage renal"],
    "anemia": ["anaemia", "anemic", "low hemoglobin"],
    "heart disease": ["coronary heart disease", "cad", "ischemic heart disease", "coronary artery disease", "heart attack", "myocardial infarction"],
    "heart failure": ["chf", "congestive heart failure", "cardiac failure"],
    "atrial fibrillation": ["afib", "a fib", "af"],
    "hyperlipidemia": ["high cholesterol", "hypercholesterolemia", "dyslipidemia", "hypertriglyceridemia"],
    "osteoarthritis": ["oa", "arthritis", "degenerative joint disease"],
    "osteoporosis": ["brittle bones", "low bone density"],
    "depression": ["depressed", "major depression", "depressive disorder"],
    "anxiety": ["anxious", "generalized anxiety"],
    "cancer": ["malignancy", "tumor", "tumour", "neoplasm", "carcinoma", "oncology patients"],
    "chronic pain": ["long term pain", "persistent pain"],
    "sinusitis": ["sinus infection"],
    "stroke": ["cva", "cerebrovascular accident"],
    "dementia": ["alzheimer", "alzheimers"],
    "drug overdose": ["overdose"],
    "fracture": ["broken bone", "fractures"],
}

# Synthea condition text -> canonical concept (substring rules, checked in order)
CONDITION_RULES: list[tuple[str, str]] = [
    ("prediabetes", "prediabetes"),
    ("diabetes", "diabetes"),
    ("hypertension", "hypertension"),
    ("obesity", "obesity"),
    ("body mass index 30", "obesity"),
    ("asthma", "asthma"),
    ("chronic obstructive", "copd"),
    ("emphysema", "copd"),
    ("chronic kidney disease", "chronic kidney disease"),
    ("end-stage renal", "chronic kidney disease"),
    ("renal disease", "chronic kidney disease"),
    ("anemia", "anemia"),
    ("ischemic heart disease", "heart disease"),
    ("coronary", "heart disease"),
    ("myocardial infarction", "heart disease"),
    ("heart failure", "heart failure"),
    ("atrial fibrillation", "atrial fibrillation"),
    ("hyperlipidemia", "hyperlipidemia"),
    ("hypertriglyceridemia", "hyperlipidemia"),
    ("osteoarthritis", "osteoarthritis"),
    ("osteoporosis", "osteoporosis"),
    ("depress", "depression"),
    ("anxiety", "anxiety"),
    ("neoplasm", "cancer"),
    ("carcinoma", "cancer"),
    ("cancer", "cancer"),
    ("chronic pain", "chronic pain"),
    ("low back pain", "chronic pain"),
    ("sinusitis", "sinusitis"),
    ("stroke", "stroke"),
    ("dementia", "dementia"),
    ("alzheimer", "dementia"),
    ("overdose", "drug overdose"),
    ("fracture", "fracture"),
]

SALT_WORDS = {
    "hydrochloride", "hcl", "sodium", "potassium", "bitartrate", "phosphate", "sulfate", "succinate",
    "tartrate", "besylate", "maleate", "citrate", "calcium", "acetate", "propionate", "mesylate",
}


def canonical_condition(text: str) -> str | None:
    t = text.lower()
    for needle, concept in CONDITION_RULES:
        if needle in t:
            return concept
    return None


def generic_name(description: str) -> str:
    """'24 HR Metformin hydrochloride 500 MG Extended Release Oral Tablet' -> 'metformin'."""
    d = re.sub(r"\bNDA\d+\b", " ", description)  # FDA application numbers, not names
    d = re.sub(r"^\{.*?\}\s*", "", d)  # contraceptive packs
    d = re.sub(r"^\(?(?:\d+(?:\.\d+)?\s*(?:HR|ML|ACTUAT|DAY)\s+)+", "", d, flags=re.I)
    d = d.replace("(", " ").replace(")", " ")
    words = [w for w in re.findall(r"[A-Za-z][A-Za-z\-]*", d)]
    for w in words:
        lw = w.lower()
        if lw in DRUG_CLASSES and DRUG_CLASSES[lw]:
            return lw
    for w in words:
        lw = w.lower()
        if lw not in SALT_WORDS and lw not in {"oral", "tablet", "injection", "mg", "ml"} and len(lw) > 2:
            return lw
    return words[0].lower() if words else description.lower()


def generic_names(description: str) -> list[str]:
    """All known ingredients, so 'Acetaminophen / Oxycodone [Percocet]' yields both."""
    words = {w.lower() for w in re.findall(r"[A-Za-z][A-Za-z\-]*", re.sub(r"\bNDA\d+\b", " ", description))}
    known = sorted(w for w in words if DRUG_CLASSES.get(w))
    return known or [generic_name(description)]


def classes_of(generic: str) -> list[str]:
    return DRUG_CLASSES.get(generic, [])
