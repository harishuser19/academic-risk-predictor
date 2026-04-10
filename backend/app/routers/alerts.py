from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.rbac import require_mentor
from app.models.user import User
from app.models.student import Student, RiskScore
from app.services.alerts.twilio_service import send_sms_alert
from app.services.alerts.sendgrid_service import send_email_alert
from app.config import settings

router = APIRouter()


@router.post("/send/{student_id}")
def send_alert(student_id: int, db: Session = Depends(get_db),
               current_user: User = Depends(require_mentor)):
    """Manually trigger an alert for a student."""
    s = db.query(Student).filter(Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")

    latest = db.query(RiskScore).filter(
        RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
    if not latest:
        raise HTTPException(status_code=400, detail="No risk score available")

    sms_result = email_result = None
    mentor = s.mentor or current_user

    if mentor.phone:
        sms_result = send_sms_alert(
            mentor.phone, s.user.name, latest.score,
            latest.human_readable or "Please review student profile.")

    email_result = send_email_alert(
        mentor.email, mentor.name, s.user.name,
        latest.score, latest.human_readable or "Please review student profile.", s.student_id)

    return {
        "student": s.user.name,
        "risk_score": latest.score,
        "risk_level": latest.risk_level,
        "sms": sms_result,
        "email": email_result,
    }


@router.post("/test")
def test_alert(to_email: str, to_phone: str = None, current_user: User = Depends(require_mentor)):
    """Send a test alert to verify configuration."""
    email_result = send_email_alert(
        to_email, current_user.name, "Test Student", 85.0,
        "This is a test alert from the Academic Risk Predictor system.", "STU-TEST")
    sms_result = None
    if to_phone:
        sms_result = send_sms_alert(to_phone, "Test Student", 85.0, "This is a test alert.")
    return {"email": email_result, "sms": sms_result}


@router.get("/threshold-check")
def threshold_check(db: Session = Depends(get_db), current_user: User = Depends(require_mentor)):
    """Check all students and list those above alert threshold."""
    students = db.query(Student).filter(Student.mentor_id == current_user.id).all()
    alerts = []
    for s in students:
        latest = db.query(RiskScore).filter(
            RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
        if latest and latest.score >= settings.RISK_THRESHOLD_HIGH:
            alerts.append({
                "student_id": s.student_id,
                "name": s.user.name,
                "score": latest.score,
                "explanation": latest.human_readable,
            })
    return {"high_risk_students": alerts, "count": len(alerts)}
