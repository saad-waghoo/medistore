"""
Symptom-to-specialty triage: train, compare against baselines, pick a model.

  .venv/bin/python -m medistore_ml.triage.train

Protocol
  * Data: gretelai/symptom_to_diagnosis (853 train / 212 test, Apache-2.0).
  * Labels: each diagnosis is mapped to one of 11 bookable specialties.
  * Model selection uses 5-fold stratified CV on the training split only.
    The test split is scored once, at the end, for the report.
  * Two formulations are compared: predict the specialty directly, or predict
    the diagnosis (finer supervision) and map it to its specialty.
"""
from __future__ import annotations

import json
import random
import time
from dataclasses import dataclass, field
from pathlib import Path

import joblib
import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import FeatureUnion, Pipeline

from ..paths import DATA, MODELS, REPORTS
from .redflags import check_red_flags
from .specialties import ABSTAIN_BELOW, FALLBACK, SPECIALTIES, SPECIALTY_OF

SEED = 13
EMBEDDER = "BAAI/bge-small-en-v1.5"
FINETUNE_BASE = "distilbert-base-uncased"


def set_seed(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    try:
        import torch

        torch.manual_seed(seed)
    except ImportError:
        pass


def load_split(split: str) -> tuple[list[str], list[str]]:
    rows = [json.loads(l) for l in (DATA / "symptoms" / f"{split}.jsonl").read_text().splitlines() if l.strip()]
    return [r["input_text"] for r in rows], [r["output_text"] for r in rows]


def to_specialty(diagnoses: list[str]) -> list[str]:
    return [SPECIALTY_OF[d] for d in diagnoses]


def bootstrap_ci(y_true, y_pred, n=2000, seed=SEED) -> tuple[float, float]:
    rng = np.random.default_rng(seed)
    y_true, y_pred = np.asarray(y_true), np.asarray(y_pred)
    scores = []
    for _ in range(n):
        idx = rng.integers(0, len(y_true), len(y_true))
        scores.append((y_true[idx] == y_pred[idx]).mean())
    lo, hi = np.percentile(scores, [2.5, 97.5])
    return float(lo), float(hi)


def top_k_accuracy(proba: np.ndarray, classes: list[str], y_true: list[str], k: int = 3) -> float:
    top = np.argsort(-proba, axis=1)[:, :k]
    return float(np.mean([y in {classes[j] for j in row} for row, y in zip(top, y_true)]))


def specialty_proba(proba: np.ndarray, classes: list[str]) -> np.ndarray:
    """Sum diagnosis probabilities into their specialties."""
    out = np.zeros((proba.shape[0], len(SPECIALTIES)))
    for j, c in enumerate(classes):
        out[:, SPECIALTIES.index(SPECIALTY_OF.get(c, c))] += proba[:, j]
    return out


def expected_calibration_error(conf: np.ndarray, correct: np.ndarray, bins: int = 10) -> float:
    edges = np.linspace(0, 1, bins + 1)
    ece = 0.0
    for lo, hi in zip(edges[:-1], edges[1:]):
        m = (conf > lo) & (conf <= hi)
        if m.any():
            ece += m.mean() * abs(correct[m].mean() - conf[m].mean())
    return float(ece)


# ---------------------------------------------------------------- models


def tfidf_lr(C: float = 10.0) -> Pipeline:
    feats = FeatureUnion(
        [
            ("word", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, min_df=1)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True, min_df=2)),
        ]
    )
    return Pipeline([("tfidf", feats), ("lr", LogisticRegression(C=C, max_iter=4000))])


class Embedder:
    _cache: dict[str, "Embedder"] = {}

    def __init__(self, name: str):
        from sentence_transformers import SentenceTransformer

        self.name = name
        self.model = SentenceTransformer(name, device=_device())

    @classmethod
    def get(cls, name: str) -> "Embedder":
        if name not in cls._cache:
            cls._cache[name] = Embedder(name)
        return cls._cache[name]

    def encode(self, texts: list[str]) -> np.ndarray:
        return self.model.encode(texts, batch_size=64, normalize_embeddings=True, show_progress_bar=False)


def _device() -> str:
    import torch

    return "mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu"


@dataclass
class EmbedLR:
    """Frozen sentence embeddings + logistic regression. Small, fast, no fine-tuning."""

    embedder: str = EMBEDDER
    C: float = 8.0
    clf: LogisticRegression | None = None

    def fit(self, X: list[str], y: list[str]) -> "EmbedLR":
        self.clf = LogisticRegression(C=self.C, max_iter=4000).fit(Embedder.get(self.embedder).encode(X), y)
        return self

    def predict_proba(self, X: list[str]) -> np.ndarray:
        return self.clf.predict_proba(Embedder.get(self.embedder).encode(X))

    @property
    def classes_(self) -> list[str]:
        return list(self.clf.classes_)


@dataclass
class Ensemble:
    """Average of TF-IDF (lexical) and embedding (semantic) probabilities over diagnoses."""

    C_tfidf: float = 10.0
    lexical: Pipeline | None = None
    semantic: EmbedLR | None = None

    def fit(self, X: list[str], y: list[str]) -> "Ensemble":
        self.lexical = tfidf_lr(self.C_tfidf).fit(X, y)
        self.semantic = EmbedLR().fit(X, y)
        assert list(self.lexical.classes_) == self.semantic.classes_
        return self

    def predict_proba(self, X: list[str]) -> np.ndarray:
        return 0.5 * self.lexical.predict_proba(X) + 0.5 * self.semantic.predict_proba(X)

    @property
    def classes_(self) -> list[str]:
        return list(self.lexical.classes_)


@dataclass
class FineTuned:
    """DistilBERT fine-tuned end to end. A plain PyTorch loop, no Trainer magic."""

    base: str = FINETUNE_BASE
    epochs: int = 6
    lr: float = 5e-5
    batch: int = 16
    classes: list[str] = field(default_factory=list)
    model: object = None
    tok: object = None

    def fit(self, X: list[str], y: list[str]) -> "FineTuned":
        import torch
        from transformers import AutoModelForSequenceClassification, AutoTokenizer, get_linear_schedule_with_warmup

        set_seed()
        dev = _device()
        self.classes = sorted(set(y))
        idx = {c: i for i, c in enumerate(self.classes)}
        self.tok = AutoTokenizer.from_pretrained(self.base)
        self.model = AutoModelForSequenceClassification.from_pretrained(self.base, num_labels=len(self.classes)).to(dev)
        enc = self.tok(X, truncation=True, max_length=128, padding=True, return_tensors="pt")
        labels = torch.tensor([idx[v] for v in y])
        opt = torch.optim.AdamW(self.model.parameters(), lr=self.lr, weight_decay=0.01)
        steps = self.epochs * ((len(X) + self.batch - 1) // self.batch)
        sched = get_linear_schedule_with_warmup(opt, int(0.1 * steps), steps)
        self.model.train()
        g = torch.Generator().manual_seed(SEED)
        for _ in range(self.epochs):
            perm = torch.randperm(len(X), generator=g)
            for i in range(0, len(X), self.batch):
                b = perm[i : i + self.batch]
                out = self.model(
                    input_ids=enc["input_ids"][b].to(dev),
                    attention_mask=enc["attention_mask"][b].to(dev),
                    labels=labels[b].to(dev),
                )
                out.loss.backward()
                torch.nn.utils.clip_grad_norm_(self.model.parameters(), 1.0)
                opt.step()
                sched.step()
                opt.zero_grad()
        self.model.eval()
        return self

    def predict_proba(self, X: list[str]) -> np.ndarray:
        import torch

        dev = _device()
        out = []
        with torch.no_grad():
            for i in range(0, len(X), 64):
                enc = self.tok(X[i : i + 64], truncation=True, max_length=128, padding=True, return_tensors="pt").to(dev)
                out.append(torch.softmax(self.model(**enc).logits, -1).cpu().numpy())
        return np.concatenate(out)

    @property
    def classes_(self) -> list[str]:
        return self.classes


# ---------------------------------------------------------------- evaluation


def evaluate(name: str, make, X_tr, y_tr_dx, X_te, y_te_dx, target: str) -> dict:
    """Fit on train, score on test. `target` is 'specialty' or 'diagnosis' (then mapped)."""
    y_tr = to_specialty(y_tr_dx) if target == "specialty" else y_tr_dx
    t0 = time.time()
    model = make().fit(X_tr, y_tr)
    fit_s = time.time() - t0
    proba = model.predict_proba(X_te)
    classes = list(model.classes_)
    sp_proba = specialty_proba(proba, classes) if target == "diagnosis" else _align(proba, classes)
    y_true = to_specialty(y_te_dx)
    pred = [SPECIALTIES[i] for i in sp_proba.argmax(1)]
    conf = sp_proba.max(1)
    correct = np.array([p == t for p, t in zip(pred, y_true)])
    res = {
        "model": name,
        "target": target,
        "accuracy": accuracy_score(y_true, pred),
        "accuracy_ci95": bootstrap_ci(y_true, pred),
        "macro_f1": f1_score(y_true, pred, average="macro"),
        "top3_accuracy": top_k_accuracy(sp_proba, SPECIALTIES, y_true, 3),
        "ece": expected_calibration_error(conf, correct),
        "fit_seconds": round(fit_s, 1),
    }
    if target == "diagnosis":
        dx_pred = [classes[i] for i in proba.argmax(1)]
        res["diagnosis_accuracy"] = accuracy_score(y_te_dx, dx_pred)
    return res | {"_model": model, "_pred": pred, "_conf": conf, "_y": y_true}


def _align(proba: np.ndarray, classes: list[str]) -> np.ndarray:
    out = np.zeros((proba.shape[0], len(SPECIALTIES)))
    for j, c in enumerate(classes):
        out[:, SPECIALTIES.index(c)] = proba[:, j]
    return out


def cv_accuracy(make, X, y_dx, target: str, folds: int = 5) -> float:
    X, y_dx = np.asarray(X), np.asarray(y_dx)
    skf = StratifiedKFold(folds, shuffle=True, random_state=SEED)
    accs = []
    for tr, va in skf.split(X, y_dx):
        r = evaluate("cv", make, list(X[tr]), list(y_dx[tr]), list(X[va]), list(y_dx[va]), target)
        accs.append(r["accuracy"])
    return float(np.mean(accs))


def load_ood(name: str = "ood_cases.json") -> tuple[list[str], list[str]]:
    cases = json.loads((Path(__file__).parent / name).read_text())
    return [c["text"] for c in cases], [c["specialty"] for c in cases]


def ood_accuracy(model, target: str, name: str = "ood_cases.json") -> float:
    X, y = load_ood(name)
    proba = model.predict_proba(X)
    classes = list(model.classes_)
    sp = specialty_proba(proba, classes) if target == "diagnosis" else _align(proba, classes)
    return float(np.mean([SPECIALTIES[i] == t for i, t in zip(sp.argmax(1), y)]))


def red_flag_eval() -> dict:
    cases = json.loads((Path(__file__).parent / "redflag_cases.json").read_text())
    tp = fn = fp = tn = 0
    misses, false_alarms = [], []
    for c in cases:
        hit = bool(check_red_flags(c["text"]))
        if c["emergency"] and hit:
            tp += 1
        elif c["emergency"]:
            fn += 1
            misses.append(c["text"])
        elif hit:
            fp += 1
            false_alarms.append(c["text"])
        else:
            tn += 1
    X_te, _ = load_split("test")
    dataset_flags = [t for t in X_te if check_red_flags(t)]
    return {
        "cases": len(cases),
        "sensitivity": tp / max(1, tp + fn),
        "specificity": tn / max(1, tn + fp),
        "misses": misses,
        "false_alarms": false_alarms,
        "flagged_in_dataset_test": len(dataset_flags),
        "flagged_examples": dataset_flags[:5],
    }


def plot_confusion(y_true, y_pred, path: Path) -> None:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    cm = confusion_matrix(y_true, y_pred, labels=SPECIALTIES, normalize="true")
    fig, ax = plt.subplots(figsize=(8.5, 7.5))
    ax.imshow(cm, cmap="Blues", vmin=0, vmax=1)
    ax.set_xticks(range(len(SPECIALTIES)), SPECIALTIES, rotation=45, ha="right", fontsize=9)
    ax.set_yticks(range(len(SPECIALTIES)), SPECIALTIES, fontsize=9)
    for i in range(len(SPECIALTIES)):
        for j in range(len(SPECIALTIES)):
            if cm[i, j] >= 0.01:
                ax.text(j, i, f"{cm[i, j]:.2f}", ha="center", va="center", fontsize=7, color="white" if cm[i, j] > 0.5 else "#0F2340")
    ax.set_xlabel("Predicted specialty")
    ax.set_ylabel("True specialty")
    ax.set_title("Triage confusion matrix (test, row-normalised)")
    fig.tight_layout()
    fig.savefig(path, dpi=160)
    plt.close(fig)


def main() -> None:
    set_seed()
    X_tr, y_tr = load_split("train")
    X_te, y_te = load_split("test")
    print(f"train {len(X_tr)}  test {len(X_te)}  diagnoses {len(set(y_tr))}  specialties {len(SPECIALTIES)}")

    candidates = {
        "Majority class": (lambda: DummyClassifier(strategy="most_frequent"), "specialty"),
        "TF-IDF + LR (specialty)": (lambda: tfidf_lr(), "specialty"),
        "TF-IDF + LR (diagnosis → specialty)": (lambda: tfidf_lr(), "diagnosis"),
        f"{EMBEDDER.split('/')[-1]} + LR (specialty)": (lambda: EmbedLR(), "specialty"),
        f"{EMBEDDER.split('/')[-1]} + LR (diagnosis → specialty)": (lambda: EmbedLR(), "diagnosis"),
        "Ensemble: TF-IDF + bge-small (diagnosis → specialty)": (lambda: Ensemble(), "diagnosis"),
        "DistilBERT fine-tuned (diagnosis → specialty)": (lambda: FineTuned(), "diagnosis"),
    }

    rows = []
    for name, (make, target) in candidates.items():
        print(f"\n{name}")
        cv = cv_accuracy(make, X_tr, y_tr, target)
        res = evaluate(name, make, X_tr, y_tr, X_te, y_te, target)
        res["cv_accuracy"] = cv
        res["ood_accuracy"] = ood_accuracy(res["_model"], target)
        res["ood2_accuracy"] = ood_accuracy(res["_model"], target, "ood2_cases.json")
        print(
            f"  cv {cv:.3f}  ood {res['ood_accuracy']:.3f}  ood2 {res['ood2_accuracy']:.3f}  test acc {res['accuracy']:.3f} "
            f"[{res['accuracy_ci95'][0]:.3f}, {res['accuracy_ci95'][1]:.3f}]  macro-F1 {res['macro_f1']:.3f}  "
            f"top-3 {res['top3_accuracy']:.3f}  ECE {res['ece']:.3f}"
        )
        rows.append(res)

    # Select on cross-validation accuracy (never on test). An earlier version broke near-ties
    # toward the cheapest model and so deployed TF-IDF, which scored 58% on the first OOD set.
    # That rule was dropped *because of* the OOD result, so OOD-1 informed this choice;
    # OOD-2 was written afterwards and is the unbiased check on the deployed model.
    chosen = max(rows, key=lambda r: r["cv_accuracy"])
    print(f"\nDeploying: {chosen['model']} (cv {chosen['cv_accuracy']:.3f})")

    # Abstention: coverage vs accuracy when low-confidence suggestions fall back to primary care.
    conf, pred, y = chosen["_conf"], np.array(chosen["_pred"]), np.array(chosen["_y"])
    abst = []
    for t in (0.0, 0.3, 0.45, 0.6, 0.75):
        keep = conf >= t
        abst.append({"threshold": t, "coverage": float(keep.mean()), "accuracy_when_answered": float((pred[keep] == y[keep]).mean()) if keep.any() else None})

    plot_confusion(chosen["_y"], chosen["_pred"], REPORTS / "triage_confusion.png")
    rf = red_flag_eval()
    print(f"Red flags: sensitivity {rf['sensitivity']:.2f}  specificity {rf['specificity']:.2f} on {rf['cases']} cases")

    m = chosen["_model"]
    if isinstance(m, Pipeline):
        joblib.dump({"kind": "tfidf", "target": chosen["target"], "pipeline": m}, MODELS / "triage.joblib")
    elif isinstance(m, Ensemble):
        joblib.dump({"kind": "ensemble", "embedder": EMBEDDER, "lexical": m.lexical, "clf": m.semantic.clf}, MODELS / "triage.joblib")
    elif isinstance(m, EmbedLR):
        joblib.dump({"kind": "embed_lr", "target": chosen["target"], "embedder": EMBEDDER, "clf": m.clf}, MODELS / "triage.joblib")
    else:
        out = MODELS / "triage_distilbert"
        chosen["_model"].model.save_pretrained(out)
        chosen["_model"].tok.save_pretrained(out)
        joblib.dump({"kind": "finetuned", "path": str(out), "classes": chosen["_model"].classes}, MODELS / "triage.joblib")

    report = {
        "dataset": {"name": "gretelai/symptom_to_diagnosis", "license": "Apache-2.0", "train": len(X_tr), "test": len(X_te)},
        "ood_set": {"cases": len(load_ood()[0]), "note": "Hand-written lay phrasing, 5 per specialty, written before any model was scored on it."},
        "ood2_set": {"cases": len(load_ood("ood2_cases.json")[0]), "note": "Second hand-written set, written after the selection rule changed; unbiased check on the deployed model."},
        "selection": "Highest 5-fold CV accuracy on the training split. A cheaper-model tie-break was removed after OOD-1 showed it deployed a brittle model; see ood2 for the unbiased estimate.",
        "specialties": SPECIALTIES,
        "results": [{k: v for k, v in r.items() if not k.startswith("_")} for r in rows],
        "deployed": chosen["model"],
        "abstention": abst,
        "abstain_below": ABSTAIN_BELOW,
        "fallback": FALLBACK,
        "red_flags": rf,
    }
    (REPORTS / "triage.json").write_text(json.dumps(report, indent=2))
    print(f"Wrote {REPORTS / 'triage.json'}")


if __name__ == "__main__":
    main()
