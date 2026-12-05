"""
The patient document every ML feature consumes. The evaluation builds these from
Synthea; the MediStore API builds them from its own database, sending only what
the feature needs. Keeping one shape means what is evaluated is what is served.
"""
from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

VitalKey = Literal["systolic", "diastolic", "heart_rate", "glucose", "weight", "bmi", "egfr", "hba1c", "spo2", "temperature"]


class Reading(BaseModel):
    date: date
    value: float


class Condition(BaseModel):
    name: str
    active: bool = True
    onset: date | None = None


class Medication(BaseModel):
    name: str  # generic, e.g. "metformin"
    display: str = ""  # as written, e.g. "Metformin 500 mg extended-release tablet"
    active: bool = True
    start: date | None = None


class Note(BaseModel):
    date: date
    title: str
    text: str
    author: str = ""


class PatientDoc(BaseModel):
    id: str
    name: str = ""
    age: int | None = None
    sex: Literal["female", "male", "intersex", "unspecified"] = "unspecified"
    conditions: list[Condition] = Field(default_factory=list)
    medications: list[Medication] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)
    vitals: dict[str, list[Reading]] = Field(default_factory=dict)
    notes: list[Note] = Field(default_factory=list)

    def latest(self, key: str) -> float | None:
        r = self.vitals.get(key) or []
        return max(r, key=lambda x: x.date).value if r else None

    @property
    def active_conditions(self) -> list[str]:
        return [c.name for c in self.conditions if c.active]

    @property
    def active_medications(self) -> list[str]:
        return sorted({m.name for m in self.medications if m.active})
