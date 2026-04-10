from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.auth.rbac import require_mentor, get_current_user
from app.models.user import User, UserRole
from app.models.student import Student, RiskScore
from app.models.intervention import Intervention

router = APIRouter()


@router.get("/dashboard")
def mentor_dashboard(db: Session = Depends(get_db), current_user: User = Depends(require_mentor)):
    students = db.query(Student).filter(Student.mentor_id == current_user.id).all()
    high_risk, medium_risk, low_risk = [], [], []
    for s in students:
        latest = db.query(RiskScore).filter(
            RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
        info = {
            "id": s.id, "student_id": s.student_id,
            "name": s.user.name, "department": s.department,
            "attendance_percentage": s.attendance_percentage,
            "internal_score_avg": s.internal_score_avg,
            "risk_score": latest.score if latest else 0,
            "risk_level": latest.risk_level if latest else "low",
            "explanation": latest.human_readable if latest else "",
        }
        if latest and latest.risk_level == "high":
            high_risk.append(info)
        elif latest and latest.risk_level == "medium":
            medium_risk.append(info)
        else:
            low_risk.append(info)

    interventions = db.query(Intervention).filter(
        Intervention.mentor_id == current_user.id).order_by(
        Intervention.created_at.desc()).limit(10).all()

    return {
        "mentor": {"id": current_user.id, "name": current_user.name, "email": current_user.email},
        "summary": {
            "total": len(students),
            "high_risk": len(high_risk),
            "medium_risk": len(medium_risk),
            "low_risk": len(low_risk),
        },
        "high_risk_students": high_risk,
        "medium_risk_students": medium_risk,
        "low_risk_students": low_risk,
        "recent_interventions": [
            {
                "id": i.id,
                "student_name": i.student.user.name,
                "type": i.intervention_type.value,
                "status": i.status.value,
                "notes": i.notes,
                "created_at": i.created_at.isoformat(),
            } for i in interventions
        ],
    }


@router.get("/students/heatmap")
def student_heatmap(db: Session = Depends(get_db), current_user: User = Depends(require_mentor)):
    """Returns all students with risk data for heatmap visualization."""
    students = db.query(Student).filter(Student.mentor_id == current_user.id).all()
    heatmap = []
    for s in students:
        latest = db.query(RiskScore).filter(
            RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
        heatmap.append({
            "id": s.id,
            "name": s.user.name,
            "student_id": s.student_id,
            "department": s.department,
            "attendance": s.attendance_percentage,
            "score": s.internal_score_avg,
            "submission": s.assignment_submission_rate,
            "gpa": s.previous_semester_gpa,
            "lab": s.lab_score_avg,
            "risk_score": latest.score if latest else 0,
            "risk_level": latest.risk_level if latest else "low",
            "shap": latest.shap_explanation if latest else {},
        })
    return heatmap
