import base64
import io

import cv2
import numpy as np
from PIL import Image

TARGET_SIZE = (224, 224)
PREPROCESS_VERSION = 2


def _largest_component(mask: np.ndarray) -> np.ndarray:
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if num_labels <= 1:
        return mask

    areas = stats[1:, cv2.CC_STAT_AREA]
    largest_idx = 1 + int(np.argmax(areas))
    largest = np.zeros_like(mask)
    largest[labels == largest_idx] = 255
    return largest


def _crop_to_brain_roi(img: np.ndarray) -> np.ndarray:
    """
    Crop to the visible brain region so large black margins do not dominate
    the classifier input.
    """
    blur = cv2.GaussianBlur(img, (5, 5), 0)
    _, otsu_mask = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    fixed_mask = cv2.threshold(blur, 10, 255, cv2.THRESH_BINARY)[1]

    if np.count_nonzero(otsu_mask) < np.count_nonzero(fixed_mask) * 0.35:
        mask = fixed_mask
    else:
        mask = otsu_mask

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
    mask = _largest_component(mask)

    coords = cv2.findNonZero(mask)
    if coords is None:
        return img

    x, y, w, h = cv2.boundingRect(coords)
    if w <= 0 or h <= 0:
        return img

    pad_x = max(8, int(round(w * 0.08)))
    pad_y = max(8, int(round(h * 0.08)))
    x0 = max(0, x - pad_x)
    y0 = max(0, y - pad_y)
    x1 = min(img.shape[1], x + w + pad_x)
    y1 = min(img.shape[0], y + h + pad_y)
    cropped = img[y0:y1, x0:x1]
    return cropped if cropped.size else img


def _resize_with_padding(img: np.ndarray, target_size: tuple[int, int]) -> np.ndarray:
    target_w, target_h = target_size
    h, w = img.shape[:2]
    if h == 0 or w == 0:
        raise ValueError("Cannot resize an empty MRI crop")

    scale = min(target_w / w, target_h / h)
    new_w = max(1, int(round(w * scale)))
    new_h = max(1, int(round(h * scale)))
    resized = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_LANCZOS4)

    canvas = np.zeros((target_h, target_w), dtype=resized.dtype)
    x0 = (target_w - new_w) // 2
    y0 = (target_h - new_h) // 2
    canvas[y0:y0 + new_h, x0:x0 + new_w] = resized
    return canvas


def preprocess_mri(image_bytes: bytes) -> np.ndarray:
    """Decode, crop around the brain, enhance contrast, and normalize."""
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)

    if img is None:
        raise ValueError("Could not decode image")

    img = _crop_to_brain_roi(img)
    img = cv2.fastNlMeansDenoising(img, h=5)

    clahe = cv2.createCLAHE(clipLimit=1.5, tileGridSize=(8, 8))
    img = clahe.apply(img)
    img = _resize_with_padding(img, TARGET_SIZE)

    img_rgb = cv2.cvtColor(img, cv2.COLOR_GRAY2RGB)
    img_norm = img_rgb.astype(np.float32) / 255.0
    return img_norm


def preprocess_batch(image_bytes: bytes) -> np.ndarray:
    """Returns (1, H, W, 3) tensor ready for CNN inference."""
    img = preprocess_mri(image_bytes)
    return np.expand_dims(img, axis=0)


def pil_to_base64(pil_img: Image.Image, fmt: str = "PNG") -> str:
    buf = io.BytesIO()
    pil_img.save(buf, format=fmt)
    return base64.b64encode(buf.getvalue()).decode("utf-8")


def numpy_to_pil(arr: np.ndarray) -> Image.Image:
    if arr.max() <= 1.0:
        arr = (arr * 255).astype(np.uint8)
    return Image.fromarray(arr.astype(np.uint8))
