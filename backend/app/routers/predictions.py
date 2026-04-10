from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.auth.rbac import require_mentor, get_current_user
from app.models.user import User
from app.models.student import Student, RiskScore
from app.services.ml.predictor import predict_risk
from app.services.ml.explainer import explain_prediction
from app.config import settings

router = APIRouter()


def _student_to_features(s: Student) -> dict:
    return {
        "attendance_percentage":      s.attendance_percentage,
        "internal_score_avg":         s.internal_score_avg,
        "assignment_submission_rate":  s.assignment_submission_rate,
        "previous_semester_gpa":      s.previous_semester_gpa,
        "lab_score_avg":              s.lab_score_avg,
    }


@router.post("/student/{student_id}")
def predict_student_risk(student_id: int, db: Session = Depends(get_db),
                         current_user: User = Depends(require_mentor)):
    s = db.query(Student).filter(Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")

    features = _student_to_features(s)
    prediction = predict_risk(features)
    explanation = explain_prediction(features)

    # Save to DB
    week = db.query(RiskScore).filter(RiskScore.student_id == s.id).count() + 1
    rs = RiskScore(
        student_id=s.id,
        score=prediction["score"],
        risk_level=prediction["risk_level"],
        shap_explanation=explanation["shap_values"],
        human_readable=explanation["human_readable"],
        week_number=week,
    )
    db.add(rs)
    db.commit()
    db.refresh(rs)

    # Send alert if high risk
    alert_result = None
    if prediction["risk_level"] == "high" and s.mentor:
        from app.services.alerts.twilio_service import send_sms_alert
        from app.services.alerts.sendgrid_service import send_email_alert
        if s.mentor.phone:
            alert_result = send_sms_alert(
                s.mentor.phone, s.user.name, prediction["score"], explanation["human_readable"])
        send_email_alert(
            s.mentor.email, s.mentor.name, s.user.name,
            prediction["score"], explanation["human_readable"], s.student_id)

    return {
        "student_id": s.student_id,
        "student_name": s.user.name,
        "score": prediction["score"],
        "risk_level": prediction["risk_level"],
        "probabilities": prediction["probabilities"],
        "explanation": explanation["human_readable"],
        "top_factors": explanation["top_factors"],
        "shap_values": explanation["shap_values"],
        "week_number": week,
        "alert_sent": alert_result is not None,
    }


@router.post("/batch")
def predict_all_students(db: Session = Depends(get_db), current_user: User = Depends(require_mentor)):
    """Run predictions for all students and update DB."""
    students = db.query(Student).all()
    results = []
    for s in students:
        try:
            features = _student_to_features(s)
            pred = predict_risk(features)
            expl = explain_prediction(features)
            week = db.query(RiskScore).filter(RiskScore.student_id == s.id).count() + 1
            rs = RiskScore(student_id=s.id, score=pred["score"], risk_level=pred["risk_level"],
                           shap_explanation=expl["shap_values"],
                           human_readable=expl["human_readable"], week_number=week)
            db.add(rs)
            results.append({"student": s.student_id, "score": pred["score"],
                            "risk_level": pred["risk_level"]})
        except Exception as e:
            results.append({"student": s.student_id, "error": str(e)})
    db.commit()
    return {"results": results, "total": len(results)}


@router.get("/history/{student_id}")
def prediction_history(student_id: int, db: Session = Depends(get_db),
                       current_user: User = Depends(get_current_user)):
    s = db.query(Student).filter(Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")
    scores = db.query(RiskScore).filter(
        RiskScore.student_id == student_id).order_by(RiskScore.created_at).all()
    return [
        {
            "id": r.id, "score": r.score, "risk_level": r.risk_level,
            "human_readable": r.human_readable, "shap_explanation": r.shap_explanation,
            "week_number": r.week_number, "created_at": r.created_at.isoformat(),
        } for r in scores
    ]
