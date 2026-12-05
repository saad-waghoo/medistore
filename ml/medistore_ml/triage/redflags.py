"""
Emergency red flags. These are deliberately rules, not ML: a missed emergency is
the one error triage must not make, and rules are auditable and testable. If
any fire, the app tells the patient to seek urgent care instead of booking.
"""
from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class RedFlag:
    id: str
    message: str
    patterns: tuple[str, ...]
    # Every listed group must match somewhere in the text (AND of ORs).
    requires: tuple[tuple[str, ...], ...] = ()


def _any(*words: str) -> str:
    return r"\b(?:" + "|".join(words) + r")\b"


RED_FLAGS: tuple[RedFlag, ...] = (
    RedFlag(
        "cardiac",
        "Chest pain with breathlessness, sweating or pain spreading to the arm or jaw can be a heart attack.",
        (),
        requires=(
            (r"chest (?:pain|tightness|pressure)|pain in (?:my|the) chest|crushing (?:pain|feeling)",),
            (
                _any("breath(?:less|lessness)?", "short of breath", "shortness of breath", "sweat(?:ing|y)?", "clammy", "faint(?:ing)?")
                + r"|(?:arm|jaw|shoulder)",
            ),
        ),
    ),
    RedFlag(
        "stroke",
        "Sudden face drooping, arm weakness or slurred speech can be a stroke.",
        (
            r"face (?:is )?droop|drooping (?:face|mouth|on one side)",
            r"slurred speech|(?:can'?t|cannot|trouble) (?:speak|talking|get (?:my )?words out)",
            r"(?:sudden|suddenly).{0,40}(?:numb|weak).{0,20}(?:one side|arm|leg|face)",
            r"worst headache of my life|thunderclap",
        ),
    ),
    RedFlag(
        "breathing",
        "Severe difficulty breathing needs emergency care.",
        (
            r"(?:can'?t|cannot|unable to|struggling to) breathe",
            r"lips? (?:are |is )?(?:turning |gone |going )?(?:blue|grey|gray)",
            r"choking",
        ),
    ),
    RedFlag(
        "anaphylaxis",
        "Swelling of the throat, tongue or lips after exposure to an allergen can be anaphylaxis.",
        (r"(?:throat|tongue|lips?) (?:is |are |feels? )?(?:swelling|swollen|closing|tight)",),
    ),
    RedFlag(
        "bleeding",
        "Heavy bleeding or vomiting blood needs emergency care.",
        (
            r"(?:vomit(?:ing)?|throwing up|coughing up) blood",
            r"bleeding (?:that )?(?:won'?t|will not|does not|doesn'?t) stop",
            r"black,? tarry stool",
        ),
    ),
    RedFlag(
        "self_harm",
        "If you are thinking about harming yourself, please contact emergency services or a crisis line now.",
        (
            r"(?:kill|hurt|harm) (?:my ?self|myself)",
            r"suicid",
            r"(?:don'?t|do not) want to (?:live|be alive)",
            r"end (?:my|it) (?:life|all)",
        ),
    ),
    RedFlag(
        "consciousness",
        "Loss of consciousness, a seizure or sudden confusion needs emergency care.",
        (
            r"passed out|lost consciousness|blacked out|unconscious",
            r"seizure|convuls",
            r"(?:sudden(?:ly)?|very) confused",
        ),
    ),
)


def check_red_flags(text: str) -> list[RedFlag]:
    t = text.lower()
    hits = []
    for flag in RED_FLAGS:
        if flag.requires:
            if all(any(re.search(p, t) for p in group) for group in flag.requires):
                hits.append(flag)
        elif any(re.search(p, t) for p in flag.patterns):
            hits.append(flag)
    return hits
