"""
MediStore ML service. Internal only: the Node API is its sole client.

  ML_SERVICE_TOKEN=... .venv/bin/uvicorn medistore_ml.service:app --host 127.0.0.1 --port 8000

The Node API does all authentication, authorisation and audit logging, and sends
only the data a feature needs (e.g. a search over a doctor's own patients). This
service never sees who is asking, keeps nothing, and logs no request bodies.
"""
from __future__ import annotations

import hmac
import io
import logging
import os
import threading
import time
from functools import lru_cache

import joblib
import numpy as np
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from PIL import Image
from pydantic import BaseModel, Field

from .paths import MODELS
from .schema import PatientDoc
from .triage.redflags import check_red_flags
from .triage.specialties import ABSTAIN_BELOW, FALLBACK, SPECIALTIES, SPECIALTY_OF

log = logging.getLogger("medistore.ml")
TOKEN = os.environ.get("ML_SERVICE_TOKEN", "")
SUMMARY_MODEL = os.environ.get("ML_SUMMARY_MODEL", "Qwen/Qwen2.5-1.5B-Instruct")
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 40_000_000

app = FastAPI(title="MediStore ML", docs_url=None, redoc_url=None, openapi_url=None)


def require_token(x_internal_token: str = Header(default="")) -> None:
    # Constant-time compare. With no token configured the service refuses everything.
    if not TOKEN or not hmac.compare_digest(x_internal_token, TOKEN):
        raise HTTPException(status_code=401, detail="unauthorised")


auth = [Depends(require_token)]


# ---------------------------------------------------------------- triage


@lru_cache(maxsize=1)
def triage_model():
    bundle = joblib.load(MODELS / "triage.joblib")
    if bundle["kind"] in ("ensemble", "embed_lr"):
        from .triage.train import Embedder

        Embedder.get(bundle["embedder"])  # warm the encoder
    return bundle


def triage_proba(text: str) -> tuple[list[str], np.ndarray]:
    b = triage_model()
    if b["kind"] == "tfidf":
        return list(b["pipeline"].classes_), b["pipeline"].predict_proba([text])[0]
    from .triage.train import Embedder

    sem = b["clf"].predict_proba(Embedder.get(b["embedder"]).encode([text]))[0]
    if b["kind"] == "embed_lr":
        return list(b["clf"].classes_), sem
    lex = b["lexical"].predict_proba([text])[0]
    return list(b["lexical"].classes_), 0.5 * lex + 0.5 * sem


class TriageIn(BaseModel):
    text: str = Field(min_length=3, max_length=1000)


@app.post("/triage", dependencies=auth)
def triage(body: TriageIn):
    flags = check_red_flags(body.text)
    classes, p = triage_proba(body.text)
    spec = np.zeros(len(SPECIALTIES))
    for c, v in zip(classes, p):
        spec[SPECIALTIES.index(SPECIALTY_OF.get(c, c))] += v
    order = np.argsort(-spec)[:3]
    top = [{"specialty": SPECIALTIES[i], "probability": round(float(spec[i]), 3)} for i in order]
    abstained = top[0]["probability"] < ABSTAIN_BELOW
    return {
        "redFlags": [{"id": f.id, "message": f.message} for f in flags],
        "suggestions": top,
        "recommended": FALLBACK if abstained else top[0]["specialty"],
        "abstained": abstained,
    }


# ---------------------------------------------------------------- normalisation


def normalise(doc: PatientDoc) -> PatientDoc:
    """MediStore stores free text ("Type 2 diabetes", "Metformin"); map it onto the
    same concepts the models were evaluated on. Idempotent for Synthea documents."""
    from .vocab import canonical_condition, generic_names

    conds, seen = [], set()
    for c in doc.conditions:
        name = canonical_condition(c.name) or c.name.lower().strip()
        if name not in seen:
            seen.add(name)
            conds.append(c.model_copy(update={"name": name}))
    meds = []
    for m in doc.medications:
        for g in generic_names(m.name):
            meds.append(m.model_copy(update={"name": g, "display": m.display or m.name}))
    return doc.model_copy(update={"conditions": conds, "medications": meds})


# ---------------------------------------------------------------- search


class SearchIn(BaseModel):
    query: str = Field(min_length=2, max_length=300)
    patients: list[PatientDoc] = Field(max_length=5000)


@app.post("/search", dependencies=auth)
def search(body: SearchIn):
    from .search.engine import search as run

    parsed, matches = run(body.query, [normalise(p) for p in body.patients])
    return {
        "interpretation": parsed.explain(),
        "unmatched": parsed.unmatched,
        "matches": [{"id": m.id, "evidence": m.evidence} for m in matches],
    }


# ---------------------------------------------------------------- summary

_llm_lock = threading.Lock()  # one generation at a time; the model is not thread-safe


class SummaryIn(BaseModel):
    patient: PatientDoc


@app.post("/summarize", dependencies=auth)
def summarize(body: SummaryIn):
    from .summarize.model import summarise

    with _llm_lock:
        s = summarise(normalise(body.patient), SUMMARY_MODEL)
    return {"facts": s.facts, "narrative": s.narrative, "droppedSentences": len(s.dropped), "model": s.model, "seconds": s.seconds}


# ---------------------------------------------------------------- OCR

_ocr_lock = threading.Lock()


@app.post("/ocr/prescription", dependencies=auth)
async def ocr(request: Request):
    ctype = request.headers.get("content-type", "")
    if ctype not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(415, "Send a JPEG, PNG or WebP image")
    raw = await request.body()
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Image is larger than 8 MB")
    try:
        Image.MAX_IMAGE_PIXELS = MAX_PIXELS  # refuse decompression bombs
        img = Image.open(io.BytesIO(raw))
        if img.format not in ("JPEG", "PNG", "WEBP"):
            raise ValueError("format")
        img = img.convert("RGB")
    except Exception:
        raise HTTPException(400, "That file isn't a readable image")
    # Phone photos can be huge; 2000px on the long side is plenty for OCR.
    scale = 2000 / max(img.size)
    if scale < 1:
        img = img.resize((int(img.width * scale), int(img.height * scale)), Image.LANCZOS)
    from .ocr.pipeline import read_prescription

    with _ocr_lock:
        res = read_prescription(np.asarray(img))
    return {"fields": res.fields, "confidence": {k: round(v, 3) for k, v in res.confidence.items()}, "seconds": res.seconds, "pageFound": res.info.get("page_found")}


# ---------------------------------------------------------------- health


@app.get("/health")
def health():
    return {"status": "ok", "summaryModel": SUMMARY_MODEL, "triage": (MODELS / "triage.joblib").exists()}


@app.on_event("startup")
def warm() -> None:
    """Load models in the background so the first request isn't slow."""

    def go():
        t0 = time.time()
        try:
            triage_model()
            from .search.engine import concept_index

            concept_index()
            from .ocr.pipeline import _predictor

            _predictor()
            if os.environ.get("ML_PRELOAD_LLM", "1") == "1":
                from .summarize.model import llm

                llm(SUMMARY_MODEL)
            log.warning("models warm in %.1fs", time.time() - t0)
        except Exception as e:  # pragma: no cover
            log.error("warm-up failed: %s", e)

    threading.Thread(target=go, daemon=True).start()
