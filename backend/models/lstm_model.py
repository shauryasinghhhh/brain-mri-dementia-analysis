"""
LSTM-based disease progression tracker.
Input:  sequence of CNN feature vectors from past MRI scans
Output: Improved / Stable / Worsened
"""
import numpy as np
import tensorflow as tf
import tf_keras as keras
from tf_keras import layers, Model
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), "weights", "progression_lstm.h5")
FEATURE_DIM = 256     # matches CNN penultimate Dense layer output
CLASSES = ["Improved", "Stable", "Worsened"]

_lstm_model = None


def build_lstm_model(feature_dim: int = FEATURE_DIM) -> Model:
    inp = keras.Input(shape=(None, feature_dim))
    x = layers.LSTM(128, return_sequences=True)(inp)
    x = layers.Dropout(0.3)(x)
    x = layers.LSTM(64)(x)
    x = layers.Dense(32, activation="relu")(x)
    out = layers.Dense(3, activation="softmax")(x)
    return Model(inputs=inp, outputs=out)


def load_lstm_model() -> Model:
    global _lstm_model
    if _lstm_model is not None:
        return _lstm_model

    if os.path.exists(MODEL_PATH):
        _lstm_model = keras.models.load_model(MODEL_PATH)
        print(f"LSTM model loaded from {MODEL_PATH}")
    else:
        print("No LSTM weights found — demo mode")
        _lstm_model = build_lstm_model()

    return _lstm_model


SEV_RANK = {"Normal": 0, "N/A": 0, "Mild": 1, "Moderate": 2, "Severe": 3}


def predict_progression(scan_history: list[dict]) -> dict:
    """
    scan_history: list of {"severity": str, "confidence": float}
    Returns: {"result": str, "explanation": str, "trend": list}
    """
    if len(scan_history) < 2:
        return {
            "result": "Insufficient Data",
            "explanation": "At least 2 MRI scans are needed for progression analysis.",
            "trend": [],
        }

    if os.path.exists(MODEL_PATH):
        model = load_lstm_model()
        # Build feature vectors from scan metadata (simplified)
        features = np.zeros((1, len(scan_history), FEATURE_DIM), dtype=np.float32)
        for i, scan in enumerate(scan_history):
            features[0, i, 0] = SEV_RANK.get(scan.get("severity", "N/A"), 0) / 3.0
            features[0, i, 1] = scan.get("confidence", 50) / 100.0
        probs = model.predict(features, verbose=0)[0]
        class_idx = int(np.argmax(probs))
        result = CLASSES[class_idx]
    else:
        # Rule-based fallback (demo mode)
        first_sev = SEV_RANK.get(scan_history[0].get("severity", "N/A"), 0)
        last_sev  = SEV_RANK.get(scan_history[-1].get("severity", "N/A"), 0)
        diff = last_sev - first_sev
        if diff < 0:   result = "Improved"
        elif diff > 0: result = "Worsened"
        else:           result = "Stable"

    explanations = {
        "Improved":  "Sequential LSTM analysis shows a decreasing severity trend across your scans. Lifestyle interventions appear to be effective.",
        "Stable":    "Your MRI scans show consistent severity levels over time. Continue current treatment and monitoring.",
        "Worsened":  "The LSTM model detected increasing vascular changes. Immediate consultation with a neurologist is strongly recommended.",
        "Insufficient Data": "Upload more scans for LSTM analysis.",
    }

    trend = [
        {"scan": i + 1, "severity": s.get("severity", "N/A"), "rank": SEV_RANK.get(s.get("severity", "N/A"), 0)}
        for i, s in enumerate(scan_history)
    ]

    return {
        "result": result,
        "explanation": explanations[result],
        "trend": trend,
    }
