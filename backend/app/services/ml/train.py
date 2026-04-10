"""
ML Training Script — XGBoost + Random Forest Ensemble
Generates synthetic student data and trains both models.
Run: python -m app.services.ml.train
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, mean_absolute_error
import xgboost as xgb
import joblib
import os
import random

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODEL_DIR, exist_ok=True)

FEATURES = [
    "attendance_percentage",
    "internal_score_avg",
    "assignment_submission_rate",
    "previous_semester_gpa",
    "lab_score_avg",
]


def generate_synthetic_data(n_samples: int = 2000) -> pd.DataFrame:
    random.seed(42)
    np.random.seed(42)
    records = []
    for _ in range(n_samples):
        att  = np.clip(np.random.normal(72, 18), 20, 100)
        score = np.clip(np.random.normal(62, 17), 20, 100)
        sub  = np.clip(np.random.normal(75, 15), 30, 100)
        gpa  = np.clip(np.random.normal(6.8, 1.5), 3.0, 10.0)
        lab  = np.clip(np.random.normal(65, 16), 20, 100)

        # Composite risk score (ground truth)
        att_risk   = max(0, (75 - att)   * 1.2)
        score_risk = max(0, (60 - score) * 0.9)
        sub_risk   = max(0, (80 - sub)   * 0.5)
        gpa_risk   = max(0, (6.5 - gpa)  * 3.0)
        lab_risk   = max(0, (60 - lab)   * 0.4)
        noise = np.random.normal(0, 3)
        risk_score = np.clip(att_risk + score_risk + sub_risk + gpa_risk + lab_risk + noise, 0, 100)

        if risk_score >= 70:
            label = 2   # high
        elif risk_score >= 40:
            label = 1   # medium
        else:
            label = 0   # low

        records.append({
            "attendance_percentage":      round(att, 1),
            "internal_score_avg":         round(score, 1),
            "assignment_submission_rate":  round(sub, 1),
            "previous_semester_gpa":      round(gpa, 2),
            "lab_score_avg":              round(lab, 1),
            "risk_score":                 round(risk_score, 2),
            "risk_label":                 label,
        })
    return pd.DataFrame(records)


def train_models():
    print("🔄 Generating synthetic training data...")
    df = generate_synthetic_data(2000)

    X = df[FEATURES]
    y_score = df["risk_score"]
    y_label = df["risk_label"]

    X_train, X_test, ys_train, ys_test, yl_train, yl_test = train_test_split(
        X, y_score, y_label, test_size=0.2, random_state=42
    )

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s  = scaler.transform(X_test)

    # --- XGBoost Regressor (risk score 0–100) ---
    print("🧠 Training XGBoost regressor...")
    xgb_model = xgb.XGBRegressor(
        n_estimators=200, max_depth=5, learning_rate=0.08,
        subsample=0.8, colsample_bytree=0.8, random_state=42, verbosity=0
    )
    xgb_model.fit(X_train, ys_train)
    xgb_mae = mean_absolute_error(ys_test, xgb_model.predict(X_test))
    print(f"   XGBoost MAE: {xgb_mae:.2f}")

    # --- Random Forest Classifier (low/medium/high) ---
    print("🌲 Training Random Forest classifier...")
    rf_model = RandomForestClassifier(
        n_estimators=150, max_depth=8, random_state=42, n_jobs=-1
    )
    rf_model.fit(X_train_s, yl_train)
    rf_preds = rf_model.predict(X_test_s)
    print("   RF Report:\n", classification_report(yl_test, rf_preds,
          target_names=["low", "medium", "high"]))

    # --- Save models ---
    joblib.dump(xgb_model, os.path.join(MODEL_DIR, "xgb_regressor.pkl"))
    joblib.dump(rf_model,  os.path.join(MODEL_DIR, "rf_classifier.pkl"))
    joblib.dump(scaler,    os.path.join(MODEL_DIR, "scaler.pkl"))
    print(f"✅ Models saved to {MODEL_DIR}")
    return xgb_model, rf_model, scaler


if __name__ == "__main__":
    train_models()
