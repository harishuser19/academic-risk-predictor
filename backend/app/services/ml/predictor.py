"""
ML Predictor — loads trained models and generates risk scores
"""
import os
import numpy as np
import joblib
from typing import Dict, Any

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
FEATURES = [
    "attendance_percentage",
    "internal_score_avg",
    "assignment_submission_rate",
    "previous_semester_gpa",
    "lab_score_avg",
]

_xgb_model = None
_rf_model = None
_scaler = None


def _load_models():
    global _xgb_model, _rf_model, _scaler
    if _xgb_model is not None:
        return
    xgb_path = os.path.join(MODEL_DIR, "xgb_regressor.pkl")
    rf_path   = os.path.join(MODEL_DIR, "rf_classifier.pkl")
    sc_path   = os.path.join(MODEL_DIR, "scaler.pkl")

    if not os.path.exists(xgb_path):
        # Auto-train if models not found
        from app.services.ml.train import train_models
        train_models()

    _xgb_model = joblib.load(xgb_path)
    _rf_model   = joblib.load(rf_path)
    _scaler     = joblib.load(sc_path)


def predict_risk(student_data: Dict[str, float]) -> Dict[str, Any]:
    """
    Returns:
        score       : float 0–100
        risk_level  : 'low' | 'medium' | 'high'
        probabilities: dict {low, medium, high}
    """
    _load_models()
    X = np.array([[student_data[f] for f in FEATURES]])

    # XGBoost score
    xgb_score = float(np.clip(_xgb_model.predict(X)[0], 0, 100))

    # RF classification with probabilities
    X_scaled = _scaler.transform(X)
    proba = _rf_model.predict_proba(X_scaled)[0]
    label_idx = int(np.argmax(proba))
    labels = ["low", "medium", "high"]
    rf_label = labels[label_idx]

    # Composite score: 70% XGBoost + 30% RF contribution
    rf_score_contrib = label_idx * 35.0  # 0, 35, or 70
    composite = round(0.7 * xgb_score + 0.3 * rf_score_contrib, 1)
    composite = float(np.clip(composite, 0, 100))

    risk_level = "high" if composite >= 70 else ("medium" if composite >= 40 else "low")

    return {
        "score": composite,
        "risk_level": risk_level,
        "probabilities": {
            "low":    round(float(proba[0]), 3),
            "medium": round(float(proba[1]), 3),
            "high":   round(float(proba[2]), 3),
        },
    }
