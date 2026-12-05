from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
MODELS = ROOT / "models"
REPORTS = ROOT / "reports"

for p in (MODELS, REPORTS):
    p.mkdir(exist_ok=True)
