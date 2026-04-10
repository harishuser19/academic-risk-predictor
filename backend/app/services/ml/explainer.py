"""
SHAP Explainer — generates human-readable explanations from SHAP values
"""
import numpy as np
import shap
import joblib
import os
from typing import Dict, Any

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
FEATURES = [
    "attendance_percentage",
    "internal_score_avg",
    "assignment_submission_rate",
    "previous_semester_gpa",
    "lab_score_avg",
]

FEATURE_LABELS = {
    "attendance_percentage":      "Attendance",
    "internal_score_avg":         "Internal Assessment Score",
    "assignment_submission_rate": "Assignment Submission Rate",
    "previous_semester_gpa":      "Previous GPA",
    "lab_score_avg":              "Lab Score",
}

_explainer = None


def _get_explainer():
    global _explainer
    if _explainer is not None:
        return _explainer
    xgb_path = os.path.join(MODEL_DIR, "xgb_regressor.pkl")
    if not os.path.exists(xgb_path):
        from app.services.ml.train import train_models
        train_models()
    model = joblib.load(xgb_path)
    _explainer = shap.TreeExplainer(model)
    return _explainer


def explain_prediction(student_data: Dict[str, float]) -> Dict[str, Any]:
    """
    Returns:
        shap_values: dict {feature: shap_value}
        human_readable: human-readable explanation string
        top_factors: sorted list of (feature_label, shap_value)
    """
    explainer = _get_explainer()
    X = np.array([[student_data[f] for f in FEATURES]])
    shap_values = explainer.shap_values(X)[0]  # shape: (n_features,)

    shap_dict = {f: round(float(v), 3) for f, v in zip(FEATURES, shap_values)}

    # Sort by absolute impact
    sorted_factors = sorted(shap_dict.items(), key=lambda x: abs(x[1]), reverse=True)
    top_factors = [(FEATURE_LABELS[f], v) for f, v in sorted_factors[:3]]

    human_readable = _generate_explanation(student_data, shap_dict, sorted_factors)

    return {
        "shap_values": shap_dict,
        "human_readable": human_readable,
        "top_factors": top_factors,
    }


def _generate_explanation(student_data: dict, shap_dict: dict, sorted_factors: list) -> str:
    parts = []
    for feature, shap_val in sorted_factors[:3]:
        label = FEATURE_LABELS[feature]
        value = student_data[feature]
        if abs(shap_val) < 1.0:
            continue
        if shap_val > 0:
            if feature == "attendance_percentage":
                parts.append(f"attendance dropped to {value:.0f}% (below 75% threshold)")
            elif feature == "internal_score_avg":
                parts.append(f"internal score is low at {value:.0f}/100")
            elif feature == "assignment_submission_rate":
                parts.append(f"only {value:.0f}% of assignments submitted")
            elif feature == "previous_semester_gpa":
                parts.append(f"previous GPA of {value:.1f} is below expected")
            elif feature == "lab_score_avg":
                parts.append(f"lab performance is weak at {value:.0f}/100")
        else:
            parts.append(f"{label} is performing well ({value:.1f})")

    if not parts:
        return "Student metrics are within acceptable range. Continue monitoring."

    return "Student at risk: " + "; ".join(parts) + "."
