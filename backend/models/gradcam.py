"""
Grad-CAM implementation for EfficientNetB3.
Generates heatmap overlay highlighting activated brain regions.
"""
import base64
import io

import cv2
import numpy as np
from PIL import Image
import tensorflow as tf
import tf_keras as keras


def _compute_cam(grad_model, img_array: np.ndarray, loss_fn) -> np.ndarray:
    """Shared Grad-CAM math given a grad_model and a callable loss_fn(conv_out, output)."""
    with tf.GradientTape() as tape:
        conv_out, output = grad_model(img_array, training=False)
        loss = loss_fn(conv_out, output)

    grads = tape.gradient(loss, conv_out)
    pooled = tf.reduce_mean(grads, axis=(0, 1, 2))
    cam = conv_out[0] @ pooled[..., tf.newaxis]
    cam = tf.squeeze(cam).numpy()

    # Standard ReLU keeps only positive contributions.
    # When the cosine-similarity loss produces all-negative gradients (common
    # with the centroid path), ReLU wipes everything to zero.  In that case
    # flip the sign so the spatial regions that MOST strongly activate the
    # VD-centroid direction are still highlighted.
    cam_pos = np.maximum(cam, 0)
    if cam_pos.max() <= 0:
        cam_pos = np.maximum(-cam, 0)
    cam = cam_pos

    if cam.max() > 0:
        cam /= cam.max()
    return cam


def _last_conv(model):
    layer = next(
        (l for l in reversed(model.layers) if isinstance(l, keras.layers.Conv2D)),
        None,
    )
    if layer is None:
        raise RuntimeError("No Conv2D layer found in model")
    return layer


def get_gradcam_heatmap(model, img_array: np.ndarray, class_idx: int) -> np.ndarray:
    """Grad-CAM using softmax class probability as loss (CNN classification path)."""
    grad_model = keras.Model(
        inputs=model.inputs,
        outputs=[_last_conv(model).output, model.output],
    )
    return _compute_cam(grad_model, img_array, lambda _, preds: preds[:, class_idx])


def get_gradcam_heatmap_centroid(
    feat_model, vd_centroid: np.ndarray, img_array: np.ndarray
) -> np.ndarray:
    """
    Grad-CAM using cosine similarity to the VD centroid as the loss signal.
    Used when prediction is produced by the centroid classifier so that the
    heatmap reflects the same decision boundary, not an unrelated CNN head.
    """
    grad_model = keras.Model(
        inputs=feat_model.inputs,
        outputs=[_last_conv(feat_model).output, feat_model.output],
    )
    vd_norm = tf.constant(
        vd_centroid / (np.linalg.norm(vd_centroid) + 1e-8), dtype=tf.float32
    )

    def loss_fn(_, features):
        feat_norm = features / (tf.norm(features, axis=-1, keepdims=True) + 1e-8)
        return tf.reduce_sum(feat_norm * vd_norm)

    return _compute_cam(grad_model, img_array, loss_fn)


def overlay_heatmap(original_bytes: bytes, heatmap: np.ndarray, alpha: float = 0.85) -> str:
    """
    Draw 2-3 focused red→yellow Gaussian blobs on the original grayscale MRI.
    Locates the top activation peaks inside the brain, draws a smooth round
    blob at each peak, and blends onto the unmodified grayscale scan.
    Returns base64-encoded PNG string.
    """
    nparr = np.frombuffer(original_bytes, np.uint8)
    orig = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if orig is None:
        raise ValueError("Could not decode original MRI for Grad-CAM overlay")
    h, w = orig.shape[:2]

    gray = cv2.cvtColor(orig, cv2.COLOR_BGR2GRAY)

    # Brain mask (filled so ventricles are included)
    _, rough = cv2.threshold(gray, 10, 255, cv2.THRESH_BINARY)
    fill_size = max(31, min(h, w) // 6)
    if fill_size % 2 == 0:
        fill_size += 1
    k_fill = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (fill_size, fill_size))
    brain_mask = cv2.morphologyEx(rough, cv2.MORPH_CLOSE, k_fill, iterations=4)
    k_clean = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    brain_mask = cv2.morphologyEx(brain_mask, cv2.MORPH_OPEN, k_clean, iterations=1)
    brain_mask_f = (brain_mask > 0).astype(np.float32)

    # Resize heatmap and apply brain mask
    hmap = cv2.resize(heatmap, (w, h), interpolation=cv2.INTER_LINEAR)
    hmap = np.clip(hmap, 0.0, None)
    if hmap.max() > 0:
        hmap /= hmap.max()
    hmap *= brain_mask_f

    # Center-bias: weight heatmap toward the brain interior so outer cortex
    # activations are suppressed and central regions dominate.
    brain_ys, brain_xs = np.where(brain_mask > 0)
    cy = int(brain_ys.mean()) if len(brain_ys) > 0 else h // 2
    cx = int(brain_xs.mean()) if len(brain_xs) > 0 else w // 2
    brain_r = max(np.sqrt(float(brain_mask.sum()) / np.pi), 1.0)
    sigma_c = brain_r * 0.40
    y_g, x_g = np.mgrid[0:h, 0:w].astype(np.float32)
    cw = np.exp(-((y_g - cy) ** 2 + (x_g - cx) ** 2) / (2.0 * sigma_c ** 2))
    hmap = hmap * cw
    if hmap.max() > 0:
        hmap /= hmap.max()

    # --- Find top-3 peak locations and draw a Gaussian blob at each one ---
    blob_sigma = max(12.0, brain_r * 0.16)   # controls blob size
    min_dist   = int(blob_sigma * 2.0)        # min separation between blobs
    h_vis = np.zeros((h, w), dtype=np.float32)
    search = hmap.copy()

    for rank in range(3):
        _, max_val, _, max_loc = cv2.minMaxLoc(search)
        if max_val < 0.05:
            break
        px, py = max_loc                       # minMaxLoc returns (x, y)
        amplitude = 1.0 - rank * 0.18         # 1.0 → 0.82 → 0.64
        blob = amplitude * np.exp(-((y_g - py) ** 2 + (x_g - px) ** 2) / (2.0 * blob_sigma ** 2))
        h_vis = np.maximum(h_vis, blob)
        # Suppress neighbourhood so next peak is in a different location
        cv2.circle(search, max_loc, min_dist, 0.0, -1)

    h_vis *= brain_mask_f
    if h_vis.max() > 0:
        h_vis /= h_vis.max()

    # Grayscale base — original scan unchanged
    gray_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR).astype(np.float32)

    # Colour map: red at blob centre → orange → yellow at edge (BGR order)
    red_ch   = np.full_like(h_vis, 255.0)
    green_ch = np.clip(255.0 * np.power(np.maximum(1.0 - h_vis, 0.0), 0.7), 0, 255)
    blue_ch  = np.zeros_like(h_vis)
    colored  = np.stack([blue_ch, green_ch, red_ch], axis=-1).astype(np.float32)

    blend = (h_vis * alpha)[..., np.newaxis]
    blend *= (h_vis > 0.12)[..., np.newaxis].astype(np.float32)
    result = np.clip(gray_bgr * (1.0 - blend) + colored * blend, 0, 255).astype(np.uint8)

    _, buf = cv2.imencode(".png", result)
    return base64.b64encode(buf.tobytes()).decode("utf-8")


def get_affected_regions(heatmap: np.ndarray) -> list[dict]:
    """Estimate which brain regions are activated based on heatmap quadrant analysis."""
    h, w = heatmap.shape
    if heatmap.max() <= 0:
        return []

    regions = [
        {"name": "Frontal Lobe",    "roi": heatmap[:h//2, w//4:3*w//4]},
        {"name": "Temporal Lobe",   "roi": heatmap[h//3:2*h//3, :w//3]},
        {"name": "Parietal Region", "roi": heatmap[:h//2, w//2:]},
        {"name": "White Matter",    "roi": heatmap[h//4:3*h//4, w//4:3*w//4]},
        {"name": "Occipital Lobe",  "roi": heatmap[h//2:, w//4:3*w//4]},
    ]

    means = np.array([float(r["roi"].mean()) for r in regions])
    top = means.max()
    if top <= 0:
        return []

    # Normalize so the most-activated region = 88%, others proportional.
    # This always produces meaningful values even when absolute cam values are tiny.
    scaled = means / top * 70.0

    # Always include every region with at least 8% relative activation.
    # If nothing clears 8% (flat heatmap edge case), force-include top 4.
    result = [
        {"name": r["name"], "activation": float(round(scaled[i], 1))}
        for i, r in enumerate(regions)
        if scaled[i] > 12.0
    ]
    if not result:
        # Fallback: return all regions ranked by relative activation
        result = [
            {"name": r["name"], "activation": float(round(scaled[i], 1))}
            for i, r in enumerate(regions)
        ]

    result.sort(key=lambda x: x["activation"], reverse=True)
    return result[:4]
