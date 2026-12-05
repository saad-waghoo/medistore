"""
Map the dataset's 22 diagnoses onto the specialties a patient can actually book.
The classifier suggests a *department*, never a diagnosis: telling a patient
"you probably have dengue" would be both unsafe and outside what the data supports.
"""

SPECIALTY_OF = {
    "allergy": "Allergy and immunology",
    "drug reaction": "Allergy and immunology",
    "arthritis": "Orthopedics",
    "cervical spondylosis": "Orthopedics",
    "bronchial asthma": "Pulmonology",
    "pneumonia": "Pulmonology",
    "common cold": "Primary care",
    "hypertension": "Cardiology",
    "varicose veins": "Cardiology",
    "diabetes": "Endocrinology",
    "gastroesophageal reflux disease": "Gastroenterology",
    "peptic ulcer disease": "Gastroenterology",
    "jaundice": "Gastroenterology",
    "impetigo": "Dermatology",
    "psoriasis": "Dermatology",
    "fungal infection": "Dermatology",
    "chicken pox": "Infectious disease",
    "dengue": "Infectious disease",
    "malaria": "Infectious disease",
    "typhoid": "Infectious disease",
    "migraine": "Neurology",
    "urinary tract infection": "Urology",
}

SPECIALTIES = sorted(set(SPECIALTY_OF.values()))

# Below this confidence the suggestion falls back to primary care, which can always refer on.
ABSTAIN_BELOW = 0.45
FALLBACK = "Primary care"
