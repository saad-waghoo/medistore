"""
Classical image processing that turns a phone photo of a prescription into
something an OCR model reads well. Each step is a standard DSP operation:

  1. page localisation   Canny edges -> largest quadrilateral contour -> homography
                         (four-point perspective transform) to a flat, upright page
  2. flat-field          estimate the illumination field with a large-kernel morphological
     correction          closing and divide it out (removes gradients and soft shadows)
  3. denoising           non-local means, which keeps stroke edges sharp
  4. deskew              projection-profile search: the rotation that maximises the variance
                         of the row-sum profile aligns text lines with the pixel grid
  5. contrast            CLAHE (contrast-limited adaptive histogram equalisation)

Steps are individually switchable so the evaluation can ablate each one.
"""
from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np


@dataclass(frozen=True)
class Steps:
    localise: bool = True
    flatten: bool = True
    denoise: bool = True
    deskew: bool = True
    contrast: bool = True


ALL = Steps()
NONE = Steps(False, False, False, False, False)
# CLAHE was dropped from the default after a separate development set showed it amplifies
# noise and shadow edges on harsh photos (reports/ocr_dev_decision.json).
DEFAULT = Steps(contrast=False)


def _order(pts: np.ndarray) -> np.ndarray:
    s, diff = pts.sum(1), np.diff(pts, axis=1).ravel()
    return np.float32([pts[np.argmin(s)], pts[np.argmin(diff)], pts[np.argmax(s)], pts[np.argmax(diff)]])


def localise_page(img: np.ndarray) -> tuple[np.ndarray, bool]:
    """Find the paper and warp it flat. Returns (image, found)."""
    h, w = img.shape[:2]
    scale = 900 / max(h, w)
    small = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_RGB2GRAY)
    gray = cv2.GaussianBlur(gray, (5, 5), 0)
    # Paper is the large bright region; Otsu separates it from the table even under shading.
    _, mask = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    edges = cv2.Canny(mask, 50, 150)
    edges = cv2.dilate(edges, np.ones((3, 3), np.uint8))
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in sorted(contours, key=cv2.contourArea, reverse=True)[:5]:
        if cv2.contourArea(c) < 0.2 * small.shape[0] * small.shape[1]:
            break
        approx = cv2.approxPolyDP(c, 0.02 * cv2.arcLength(c, True), True)
        if len(approx) == 4:
            quad = _order(approx.reshape(4, 2) / scale)
            wa = np.linalg.norm(quad[1] - quad[0])
            ha = np.linalg.norm(quad[3] - quad[0])
            W, H = int(max(wa, np.linalg.norm(quad[2] - quad[3]))), int(max(ha, np.linalg.norm(quad[2] - quad[1])))
            if W < 100 or H < 100:
                continue
            M = cv2.getPerspectiveTransform(quad, np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
            return cv2.warpPerspective(img, M, (W, H), flags=cv2.INTER_CUBIC), True
    return img, False


def flatten_illumination(gray: np.ndarray) -> np.ndarray:
    """Flat-field correction: divide by a smooth estimate of the lighting."""
    k = max(31, (min(gray.shape) // 12) | 1)
    background = cv2.morphologyEx(gray, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    background = cv2.GaussianBlur(background, (0, 0), k / 4)
    flat = gray.astype(np.float32) / np.maximum(background.astype(np.float32), 1) * 235
    return np.clip(flat, 0, 255).astype(np.uint8)


def estimate_skew(gray: np.ndarray, search: float = 6.0, step: float = 0.25) -> float:
    """Angle (degrees) whose rotation makes text rows sharpest in the horizontal projection."""
    small = cv2.resize(gray, None, fx=0.4, fy=0.4, interpolation=cv2.INTER_AREA)
    ink = (255 - cv2.threshold(small, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]).astype(np.float32)
    h, w = ink.shape
    best, best_score = 0.0, -1.0
    for a in np.arange(-search, search + 1e-9, step):
        M = cv2.getRotationMatrix2D((w / 2, h / 2), a, 1.0)
        prof = cv2.warpAffine(ink, M, (w, h), flags=cv2.INTER_NEAREST).sum(1)
        score = float(np.var(prof))
        if score > best_score:
            best, best_score = float(a), score
    return best


def rotate(gray: np.ndarray, angle: float) -> np.ndarray:
    h, w = gray.shape
    M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1.0)
    return cv2.warpAffine(gray, M, (w, h), flags=cv2.INTER_CUBIC, borderValue=255)


def preprocess(rgb: np.ndarray, steps: Steps = DEFAULT) -> tuple[np.ndarray, dict]:
    info: dict = {}
    img = rgb
    if steps.localise:
        img, info["page_found"] = localise_page(img)
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    if steps.flatten:
        gray = flatten_illumination(gray)
    if steps.denoise:
        gray = cv2.fastNlMeansDenoising(gray, None, h=7, templateWindowSize=7, searchWindowSize=21)
    if steps.deskew:
        info["skew_deg"] = estimate_skew(gray)
        if abs(info["skew_deg"]) >= 0.25:
            gray = rotate(gray, info["skew_deg"])
    if steps.contrast:
        gray = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)
    return cv2.cvtColor(gray, cv2.COLOR_GRAY2RGB), info
