"""
Synthetic prescription images with exact ground truth, then realistic capture damage.

There is no public dataset of prescription photos with field labels (and real ones
would be patient data), so we render our own: varied layouts, fonts (including
handwriting-style), values and date formats, then simulate how a phone camera
captures paper: perspective, rotation, uneven lighting, shadows, blur, sensor noise
and JPEG compression.
"""
from __future__ import annotations

import io
import json
import random
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT_DIRS = [Path("/System/Library/Fonts/Supplemental"), Path("/System/Library/Fonts"), Path("/usr/share/fonts/truetype/dejavu")]
PRINT_FONTS = ["Arial.ttf", "Times New Roman.ttf", "Courier New.ttf", "Georgia.ttf", "Verdana.ttf", "Tahoma.ttf", "DejaVuSans.ttf"]
HAND_FONTS = ["Bradley Hand Bold.ttf", "Noteworthy.ttc", "MarkerFelt.ttc", "Chalkboard.ttc"]

FIRST = ["Maya", "James", "Rosa", "Noah", "Aiko", "Daniel", "Grace", "Omar", "Lena", "Victor", "Priya", "Tomás", "Hana", "Felix", "Ines", "Kwame", "Sofia", "Arjun", "Mei", "Lucas"]
LAST = ["Patel", "Whitaker", "Delgado", "Fischer", "Tanaka", "Mensah", "Kim", "Haddad", "Novak", "Okafor", "Raman", "Silva", "Chen", "Marin", "Nwosu", "Berg", "Rossi", "Kowalski", "Ibrahim", "Larsen"]
DRUGS = [
    ("Metformin", ["500 mg", "850 mg", "1000 mg"], "tablet"),
    ("Lisinopril", ["5 mg", "10 mg", "20 mg"], "tablet"),
    ("Amlodipine", ["2.5 mg", "5 mg", "10 mg"], "tablet"),
    ("Atorvastatin", ["10 mg", "20 mg", "40 mg"], "tablet"),
    ("Simvastatin", ["10 mg", "20 mg"], "tablet"),
    ("Amoxicillin", ["250 mg", "500 mg"], "capsule"),
    ("Azithromycin", ["250 mg", "500 mg"], "tablet"),
    ("Omeprazole", ["20 mg", "40 mg"], "capsule"),
    ("Sertraline", ["50 mg", "100 mg"], "tablet"),
    ("Levothyroxine", ["50 mcg", "75 mcg", "100 mcg"], "tablet"),
    ("Albuterol", ["90 mcg"], "inhaler"),
    ("Ibuprofen", ["400 mg", "600 mg"], "tablet"),
    ("Hydrochlorothiazide", ["12.5 mg", "25 mg"], "tablet"),
    ("Metoprolol", ["25 mg", "50 mg"], "tablet"),
    ("Prednisone", ["5 mg", "10 mg", "20 mg"], "tablet"),
    ("Cephalexin", ["250 mg", "500 mg"], "capsule"),
    ("Losartan", ["25 mg", "50 mg", "100 mg"], "tablet"),
    ("Fluticasone", ["50 mcg"], "spray"),
    ("Doxycycline", ["100 mg"], "capsule"),
    ("Apixaban", ["2.5 mg", "5 mg"], "tablet"),
]
SIGS = [
    "Take 1 tablet by mouth once daily",
    "Take 1 tablet by mouth twice daily with meals",
    "Take 1 capsule three times daily for 7 days",
    "Take 2 tablets at bedtime",
    "Inhale 2 puffs every 4 to 6 hours as needed",
    "Take 1 tablet every morning",
    "Take 1 capsule twice daily for 10 days",
    "Take 1 tablet daily with food",
]
CLINICS = ["Harbor Family Clinic", "Northside Medical Group", "Elm Street Health Center", "Riverside Internal Medicine", "Cedar Park Physicians"]


@dataclass
class RxFields:
    patient: str
    dob: str  # ISO
    date: str  # ISO
    drug: str
    strength: str
    form: str
    sig: str
    quantity: int
    refills: int
    prescriber: str


def _font(name: str, size: int) -> ImageFont.FreeTypeFont:
    for d in FONT_DIRS:
        p = d / name
        if p.exists():
            return ImageFont.truetype(str(p), size)
    for d in FONT_DIRS:  # graceful fallback on machines without macOS fonts
        p = d / "DejaVuSans.ttf"
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default(size)


def available(fonts: list[str]) -> list[str]:
    return [f for f in fonts if any((d / f).exists() for d in FONT_DIRS)] or ["DejaVuSans.ttf"]


def fmt_date(d: date, style: int) -> str:
    return [d.isoformat(), d.strftime("%m/%d/%Y"), d.strftime("%d %b %Y"), d.strftime("%b %d, %Y")][style]


def random_fields(rng: random.Random) -> RxFields:
    drug, strengths, form = rng.choice(DRUGS)
    dob = date(1940, 1, 1) + timedelta(days=rng.randrange(0, 365 * 65))
    issued = date(2026, 1, 1) + timedelta(days=rng.randrange(0, 330))
    sig = rng.choice([s for s in SIGS if (form == "inhaler") == ("puff" in s)] or SIGS)
    if form == "capsule":
        sig = sig.replace("tablet", "capsule")
    return RxFields(
        patient=f"{rng.choice(FIRST)} {rng.choice(LAST)}",
        dob=dob.isoformat(),
        date=issued.isoformat(),
        drug=drug,
        strength=rng.choice(strengths),
        form=form,
        sig=sig,
        quantity=rng.choice([14, 20, 21, 28, 30, 60, 90]) if form != "inhaler" else 1,
        refills=rng.choice([0, 0, 1, 2, 3, 5]),
        prescriber=f"Dr. {rng.choice(FIRST)} {rng.choice(LAST)}",
    )


def render(fields: RxFields, rng: random.Random, handwriting: bool = False) -> Image.Image:
    """Draw a prescription pad. Printed header always; body in print or handwriting style."""
    W, H = 1240, 1600
    img = Image.new("RGB", (W, H), (252, 251, 247))
    d = ImageDraw.Draw(img)
    header_font = available(PRINT_FONTS)
    hf = rng.choice(header_font)
    body = rng.choice(available(HAND_FONTS) if handwriting else header_font)
    ink = (20, 30, 90) if handwriting else (25, 25, 25)
    date_style = rng.randrange(4)
    layout = rng.randrange(3)

    # Header: clinic and prescriber, as printed on a pad
    clinic = rng.choice(CLINICS)
    d.text((80, 70), clinic, font=_font(hf, 54), fill=(30, 60, 120))
    d.text((80, 140), f"{rng.randint(10, 999)} {rng.choice(['Main St', 'Oak Ave', 'Harbor Rd', 'Elm St'])}, Suite {rng.randint(1, 40)}", font=_font(hf, 30), fill=(70, 70, 70))
    d.text((80, 185), f"{fields.prescriber}   Lic. MD-{rng.randint(10000, 99999)}", font=_font(hf, 32), fill=(40, 40, 40))
    d.line([(80, 245), (W - 80, 245)], fill=(30, 60, 120), width=4)

    f = lambda s: _font(body, s)

    def fit(text: str, size: int, x: int) -> ImageFont.FreeTypeFont:
        """Shrink until the text fits inside the right margin."""
        while size > 22 and d.textlength(text, font=f(size)) > W - 80 - x:
            size -= 2
        return f(size)
    y = 300
    lab = _font(hf, 34)
    if layout in (0, 1):
        d.text((80, y), "Patient:", font=lab, fill=(60, 60, 60))
        d.text((260, y - 6), fields.patient, font=f(46), fill=ink)
        y += 80
        d.text((80, y), "DOB:", font=lab, fill=(60, 60, 60))
        d.text((260, y - 6), fmt_date(date.fromisoformat(fields.dob), date_style), font=f(42), fill=ink)
        d.text((700, y), "Date:", font=lab, fill=(60, 60, 60))
        d.text((820, y - 6), fmt_date(date.fromisoformat(fields.date), date_style), font=f(42), fill=ink)
    else:
        d.text((80, y), "Date:", font=lab, fill=(60, 60, 60))
        d.text((200, y - 6), fmt_date(date.fromisoformat(fields.date), date_style), font=f(42), fill=ink)
        y += 80
        d.text((80, y), "Name:", font=lab, fill=(60, 60, 60))
        d.text((220, y - 6), fields.patient, font=f(46), fill=ink)
        d.text((760, y), "DOB:", font=lab, fill=(60, 60, 60))
        d.text((860, y - 6), fmt_date(date.fromisoformat(fields.dob), date_style), font=f(42), fill=ink)

    y += 140
    d.text((80, y - 20), "Rx", font=_font(hf, 110), fill=(30, 60, 120))
    form_txt = fields.form if layout != 1 else fields.form.capitalize()
    rx_line = f"{fields.drug} {fields.strength} {form_txt}"
    d.text((260, y), rx_line, font=fit(rx_line, 56, 260), fill=ink)
    y += 130
    d.text((80, y), "Sig:", font=lab, fill=(60, 60, 60))
    # wrap long directions
    words, line, lines = fields.sig.split(), "", []
    for w_ in words:
        if len(line) + len(w_) > 34:
            lines.append(line)
            line = w_
        else:
            line = f"{line} {w_}".strip()
    lines.append(line)
    for i, ln in enumerate(lines):
        d.text((200, y - 6 + i * 62), ln, font=f(44), fill=ink)
    y += 62 * len(lines) + 60
    d.text((80, y), "Qty:", font=lab, fill=(60, 60, 60))
    d.text((200, y - 6), str(fields.quantity), font=f(46), fill=ink)
    d.text((520, y), "Refills:", font=lab, fill=(60, 60, 60))
    d.text((680, y - 6), str(fields.refills), font=f(46), fill=ink)

    # signature scribble
    y += 200
    pts = [(700 + i * 12, y + int(25 * np.sin(i / 2.2 + rng.random()))) for i in range(30)]
    d.line(pts, fill=ink, width=4)
    d.line([(660, y + 60), (1150, y + 60)], fill=(120, 120, 120), width=2)
    d.text((660, y + 72), "Signature", font=_font(hf, 26), fill=(110, 110, 110))
    return img


# ---------------------------------------------------------------- capture damage

LEVELS = ("scan", "phone", "harsh")


def degrade(img: Image.Image, level: str, rng: random.Random) -> Image.Image:
    a = np.asarray(img).astype(np.float32)
    h, w = a.shape[:2]
    if level == "scan":
        a += np.random.default_rng(rng.randrange(1 << 30)).normal(0, 3, a.shape)
        return _jpeg(np.clip(a, 0, 255).astype(np.uint8), 90)

    strong = level == "harsh"
    # 1. place the page on a table and photograph it at an angle (perspective + rotation)
    pad = int(0.18 * max(h, w))
    canvas = np.full((h + 2 * pad, w + 2 * pad, 3), rng.choice([(90, 70, 55), (60, 60, 65), (140, 120, 100), (35, 40, 45)]), np.float32)
    canvas[pad : pad + h, pad : pad + w] = a
    H2, W2 = canvas.shape[:2]
    j = 0.09 if strong else 0.05
    src = np.float32([[pad, pad], [pad + w, pad], [pad + w, pad + h], [pad, pad + h]])
    dst = src + np.float32([[rng.uniform(-j, j) * w, rng.uniform(-j, j) * h] for _ in range(4)])
    M = cv2.getPerspectiveTransform(src, dst)
    angle = rng.uniform(-12, 12) if strong else rng.uniform(-6, 6)
    R = np.vstack([cv2.getRotationMatrix2D((W2 / 2, H2 / 2), angle, 1.0), [0, 0, 1]])
    canvas = cv2.warpPerspective(canvas, R @ M, (W2, H2), borderMode=cv2.BORDER_REPLICATE)

    # 2. uneven lighting: a soft gradient plus, when harsh, a hard shadow band
    yy, xx = np.mgrid[0:H2, 0:W2].astype(np.float32)
    gx, gy = rng.uniform(-1, 1), rng.uniform(-1, 1)
    grad = 1 - (0.35 if strong else 0.2) * ((gx * xx / W2 + gy * yy / H2) + 1) / 2
    canvas *= grad[..., None]
    if strong:
        x0 = rng.uniform(0.2, 0.8) * W2
        shadow = np.where(xx + 0.3 * yy > x0, 0.62, 1.0).astype(np.float32)
        canvas *= cv2.GaussianBlur(shadow, (0, 0), 25)[..., None]

    # 3. optics and sensor: defocus or motion blur, noise, then JPEG
    if strong and rng.random() < 0.5:
        k = np.zeros((9, 9), np.float32)
        k[4, :] = 1 / 9
        canvas = cv2.filter2D(canvas, -1, cv2.warpAffine(k, cv2.getRotationMatrix2D((4, 4), rng.uniform(0, 180), 1), (9, 9)))
    else:
        canvas = cv2.GaussianBlur(canvas, (0, 0), rng.uniform(1.4, 2.2) if strong else rng.uniform(0.6, 1.2))
    canvas += np.random.default_rng(rng.randrange(1 << 30)).normal(0, 9 if strong else 5, canvas.shape)
    # phones downscale: simulate a 12MP→~3MP resize
    canvas = np.clip(canvas, 0, 255).astype(np.uint8)
    scale = 0.55 if strong else 0.7
    canvas = cv2.resize(canvas, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    return _jpeg(canvas, 40 if strong else 65)


def _jpeg(a: np.ndarray, q: int) -> Image.Image:
    buf = io.BytesIO()
    Image.fromarray(a).save(buf, format="JPEG", quality=q)
    return Image.open(io.BytesIO(buf.getvalue())).convert("RGB")


def build_dataset(out: Path, n: int, seed: int, handwriting_share: float = 0.0) -> list[dict]:
    """Writes clean renders plus one image per damage level, and labels.json."""
    rng = random.Random(seed)
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    for i in range(n):
        fields = random_fields(rng)
        hand = rng.random() < handwriting_share
        clean = render(fields, rng, handwriting=hand)
        row = {"id": f"rx{i:04d}", "handwriting": hand, "fields": asdict(fields), "images": {}}
        for level in LEVELS:
            p = out / f"rx{i:04d}_{level}.jpg"
            degrade(clean, level, rng).save(p, quality=95)
            row["images"][level] = p.name
        rows.append(row)
    (out / "labels.json").write_text(json.dumps(rows, indent=1))
    return rows
