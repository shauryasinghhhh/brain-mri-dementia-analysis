"""
CNN model for vascular dementia detection.

Prediction priority:
  1. Centroid classifier if vd_centroids.npz exists
  2. Saved model weights if vd_efficientnetb3.h5 exists
  3. Demo fallback probabilities
"""
import os

import numpy as np
from utils.preprocess import PREPROCESS_VERSION

CLASS_NAMES = ["Normal", "VD"]
MODEL_PATH = os.path.join(os.path.dirname(__file__), "weights", "vd_efficientnetb3.h5")
CENTROID_PATH = os.path.join(os.path.dirname(__file__), "weights", "vd_centroids.npz")
INPUT_SHAPE = (224, 224, 3)
DEMO_PROBS = np.array([0.05, 0.08, 0.74, 0.13], dtype=np.float32)

_model = None
_feat_model = None


def _feature_bank_version(data) -> int:
    if "preprocess_version" not in data.files:
        return 0
    return int(np.array(data["preprocess_version"]).reshape(()))


def ensure_feature_bank_current() -> None:
    """
    Rebuild the stored feature bank when preprocessing changes so predictions
    do not keep using stale features that were extracted with a different
    background-handling pipeline.
    """
    if not os.path.exists(CENTROID_PATH):
        return

    with np.load(CENTROID_PATH) as data:
        version = _feature_bank_version(data)

    if version == PREPROCESS_VERSION:
        return

    print(
        f"Feature bank preprocessing mismatch (found {version}, "
        f"expected {PREPROCESS_VERSION}). Rebuilding from disk..."
    )
    from routes.training import auto_train_from_disk
    auto_train_from_disk()


def build_model(num_classes: int = 2):
    import tf_keras as keras
    from tf_keras import Model, layers
    from tf_keras.applications import EfficientNetB3

    base = EfficientNetB3(
        include_top=False,
        weights="imagenet",
        input_shape=INPUT_SHAPE,
        pooling="avg",
    )

    for layer in base.layers[:-30]:
        layer.trainable = False

    x = base.output
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3)(x)
    x = layers.Dense(256, activation="relu")(x)
    x = layers.Dropout(0.2)(x)

    output = layers.Dense(num_classes, activation="softmax")(x)

    return Model(inputs=base.input, outputs=output)


def load_model():
    global _model
    if _model is not None:
        return _model

    import tf_keras as keras

    if os.path.exists(MODEL_PATH):
        _model = keras.models.load_model(MODEL_PATH)
        print(f"CNN model loaded from {MODEL_PATH}")
    else:
        print("No weights found - building untrained model (demo mode)")
        _model = build_model()
    return _model


def get_feature_extractor():
    """Return the EfficientNetB3 backbone used for centroid features."""
    global _feat_model
    if _feat_model is not None:
        return _feat_model

    from tf_keras.applications import EfficientNetB3

    _feat_model = EfficientNetB3(
        include_top=False,
        weights="imagenet",
        input_shape=INPUT_SHAPE,
        pooling="avg",
    )
    return _feat_model


def extract_features(img_array: np.ndarray) -> np.ndarray:
    """Extract a 1536-dim feature vector from a preprocessed image batch."""
    return get_feature_extractor().predict(img_array, verbose=0)[0]


def _cosine_sim(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-8))


def _top_k_mean_sim(feat_norm: np.ndarray, class_feats: np.ndarray, k: int = 3) -> float:
    """Average cosine similarity to the k closest examples in a class."""
    cf_norm = class_feats / (np.linalg.norm(class_feats, axis=1, keepdims=True) + 1e-8)
    sims = cf_norm @ feat_norm
    k = min(k, len(sims))
    return float(np.sort(sims)[-k:].mean())


def _percentile_rank(values: np.ndarray, value: float) -> float:
    """Return a 0..1 rank for value within values."""
    if len(values) == 0:
        return 0.5
    return float(np.mean(values <= value))


def _severity_weights(score: float) -> np.ndarray:
    """
    Convert a 0..1 severity score into a smooth Mild/Moderate/Severe split.
    The peaks are intentionally separated so positive scans do not collapse
    into Moderate by default.
    """
    centers = np.array([0.2, 0.52, 0.82], dtype=np.float32)
    widths = np.array([0.14, 0.12, 0.14], dtype=np.float32)
    weights = np.exp(-0.5 * ((score - centers) / widths) ** 2)
    weights += 0.05
    weights /= weights.sum()
    return weights.astype(np.float32)

def _binary_softmax(score_a: float, score_b: float, temperature: float = 45.0)-> tuple[float, float]:
    """Convert two similarity scores into stable 0..1 probabilities."""
    scores = np.array([score_a * temperature, score_b * temperature], dtype=np.float32)
    scores -= scores.max()
    exp = np.exp(scores)
    probs = exp / exp.sum()
    return float(probs[0]), float(probs[1])


def _centroid_predict(img_array: np.ndarray) -> dict:
    """
    Feature-bank classifier that compares the scan against every stored training
    image feature. Detection is driven by the nearest stored examples so the
    uploaded training scans directly influence future predictions.
    """
    with np.load(CENTROID_PATH) as data:
        vd_c = data["vd"]
        norm_c = data["normal"]
        vd_feats = data["vd_features"] if "vd_features" in data.files else vd_c[np.newaxis]
        norm_feats = data["normal_features"] if "normal_features" in data.files else norm_c[np.newaxis]

    features = extract_features(img_array)
    feat_norm = features / (np.linalg.norm(features) + 1e-8)

    vd_norm = vd_feats / (np.linalg.norm(vd_feats, axis=1, keepdims=True) + 1e-8)
    norm_norm = norm_feats / (np.linalg.norm(norm_feats, axis=1, keepdims=True) + 1e-8)
    sim_vd_all = vd_norm @ feat_norm
    sim_normal_all = norm_norm @ feat_norm

    # Use the closest stored example from each class; with tiny medical
    # datasets this is more faithful to the user-provided training scans than
    # averaging multiple neighbours into a class centroid.
    # sim_vd = float(sim_vd_all.max())
    # sim_normal = float(sim_normal_all.max())
    sim_vd = float(np.sort(sim_vd_all)[-8:].mean())
    sim_normal = float(np.sort(sim_normal_all)[-8:].mean())
    p_norm, p_vd = _binary_softmax(sim_normal, sim_vd, temperature=45.0)

    sim_to_norm = _cosine_sim(features, norm_c)
    sim_to_vd = _cosine_sim(features, vd_c)
    train_vd_to_norm = np.array([_cosine_sim(f, norm_c) for f in vd_feats], dtype=np.float32)
    train_vd_margin = np.array(
        [_cosine_sim(f, vd_c) - _cosine_sim(f, norm_c) for f in vd_feats],
        dtype=np.float32,
    )

    # Rank the current scan against known VD features. Higher rank means the
    # image looks more abnormal than a larger share of the disease examples.
    abnormality_rank = _percentile_rank(1.0 - train_vd_to_norm, 1.0 - sim_to_norm)
    margin_rank = _percentile_rank(train_vd_margin, sim_to_vd - sim_to_norm)
    severity_score = float(np.clip(0.7 * abnormality_rank + 0.3 * margin_rank, 0.0, 1.0))

    sev_weights = _severity_weights(severity_score)
    probs = np.array([p_norm, *(p_vd * sev_weights)], dtype=np.float32)

    return {
        "probabilities": probs,
        "normal_prob": float(p_norm),
        "disease_prob": float(p_vd),
        "severity_score": severity_score,
        "match_scores": {
            "nearest_vd": sim_vd,
            "nearest_normal": sim_normal,
        },
    }


def predict(img_array: np.ndarray) -> dict:
    """
    img_array: (1, 224, 224, 3) float32 in [0, 1]
    Returns prediction details plus the source that produced them.
    """
    source = "demo_fallback"
    centroid_result = None
    try:
        # if os.path.exists(CENTROID_PATH):
        #     ensure_feature_bank_current()
        #     centroid_result = _centroid_predict(img_array)
        #     probs = centroid_result["probabilities"]
        #     source = "trained_centroids"
        # elif os.path.exists(MODEL_PATH):
        #     probs = load_model().predict(img_array, verbose=0)[0]
        #     source = "saved_model"
        if os.path.exists(MODEL_PATH):
            probs = load_model().predict(img_array, verbose=0)[0]
            source = "saved_model"
        elif os.path.exists(CENTROID_PATH):
            ensure_feature_bank_current()
            centroid_result = _centroid_predict(img_array)
            probs = centroid_result["probabilities"]
            source = "trained_centroids"
        else:
            probs = DEMO_PROBS.copy()
    except Exception as exc:
        print(f"Prediction error: {exc}")
        probs = DEMO_PROBS.copy()
        source = "demo_fallback"

    if centroid_result is not None:
        p_norm = centroid_result["normal_prob"]
        p_vd = centroid_result["disease_prob"]
        severity_score = centroid_result["severity_score"]
        detected = p_vd >= 0.75

        if detected:
            if severity_score < 0.34:
                severity = "Mild"
            elif severity_score < 0.68:
                severity = "Moderate"
            else:
                severity = "Severe"
            # Calibrate: blend severity positioning (60%) + softmax margin (40%)
            # so confidence reflects how far the scan is from the decision boundary.
            sev_boost = float(severity_score)
            margin_boost = float(np.clip((p_vd - 0.5) * 8, 0.0, 1.0))
            combined = 0.6 * sev_boost + 0.4 * margin_boost
            # confidence = float(round(np.clip(78.0 + combined * 21.0, 78.0, 99.0), 1))
            confidence = float(round(np.clip(65 + p_vd * 35, 65, 99), 1))
        else:
            severity = "N/A"
            margin_boost = float(np.clip((p_norm - 0.5) * 8, 0.0, 1.0))
            # confidence = float(round(np.clip(78.0 + margin_boost * 20.0, 78.0, 98.0), 1))
            confidence = float(round(np.clip(65 + p_norm * 35, 65, 99), 1))
    else:
    #    class_idx = int(np.argmax(probs))

       p_normal = float(probs[0])
       p_vd = float(probs[1])

       detected = p_vd >= 0.65
    #    confidence = float(round(max(p_normal, p_vd) * 100, 1))
       confidence = float(round(max(p_vd, p_normal) * 100, 1))

       if not detected:
            severity = "N/A"
       elif p_vd < 0.75:
            severity = "Mild"
       elif p_vd < 0.90:
            severity = "Moderate"
       else:
            severity = "Severe"

    return {
        "prediction": "Dementia Detected" if detected else "No Dementia Detected",
        "detected": detected,
        "severity": severity if detected else "N/A",
        "confidence": confidence,
        "probabilities": {cls: float(round(p * 100, 2)) for cls, p in zip(CLASS_NAMES, probs)},
        "model_source": source,
    }
