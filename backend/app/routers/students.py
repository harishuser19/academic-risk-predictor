from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.auth.rbac import get_current_user, require_mentor
from app.models.user import User
from app.models.student import Student, RiskScore
from app.schemas.student import StudentOut, StudentListItem, StudentUpdate
from app.services.ml.predictor import predict_risk
from app.services.ml.explainer import explain_prediction

router = APIRouter()


@router.get("/", response_model=List[StudentListItem])
def list_students(db: Session = Depends(get_db), current_user: User = Depends(require_mentor)):
    students = db.query(Student).all()
    result = []
    for s in students:
        latest = db.query(RiskScore).filter(RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
        result.append(StudentListItem(
            id=s.id, student_id=s.student_id,
            name=s.user.name, email=s.user.email,
            department=s.department, semester=s.semester,
            attendance_percentage=s.attendance_percentage,
            internal_score_avg=s.internal_score_avg,
            risk_score=latest.score if latest else None,
            risk_level=latest.risk_level if latest else None,
            mentor_id=s.mentor_id,
        ))
    return result


@router.get("/{student_id}", response_model=StudentOut)
def get_student(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    s = db.query(Student).filter(Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")
    latest = db.query(RiskScore).filter(RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
    out = StudentOut(
        id=s.id, user_id=s.user_id, student_id=s.student_id,
        department=s.department, semester=s.semester, mentor_id=s.mentor_id,
        attendance_percentage=s.attendance_percentage,
        internal_score_avg=s.internal_score_avg,
        assignment_submission_rate=s.assignment_submission_rate,
        previous_semester_gpa=s.previous_semester_gpa,
        lab_score_avg=s.lab_score_avg,
        latest_risk_score=latest,
        name=s.user.name, email=s.user.email,
    )
    return out


@router.get("/me/profile")
def my_profile(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    s = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student profile not found")
    latest = db.query(RiskScore).filter(RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
    history = db.query(RiskScore).filter(RiskScore.student_id == s.id).order_by(RiskScore.created_at).all()
    return {
        "id": s.id, "student_id": s.student_id,
        "name": current_user.name, "email": current_user.email,
        "department": s.department, "semester": s.semester,
        "attendance_percentage": s.attendance_percentage,
        "internal_score_avg": s.internal_score_avg,
        "assignment_submission_rate": s.assignment_submission_rate,
        "previous_semester_gpa": s.previous_semester_gpa,
        "lab_score_avg": s.lab_score_avg,
        "latest_risk": {"score": latest.score, "risk_level": latest.risk_level,
                        "human_readable": latest.human_readable} if latest else None,
        "risk_history": [{"week": r.week_number, "score": r.score,
                          "risk_level": r.risk_level, "created_at": r.created_at.isoformat()} for r in history],
    }


@router.patch("/{student_id}", response_model=StudentOut)
def update_student(student_id: int, payload: StudentUpdate, db: Session = Depends(get_db),
                   current_user: User = Depends(require_mentor)):
    s = db.query(Student).filter(Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")
    for field, value in payload.dict(exclude_none=True).items():
        setattr(s, field, value)
    db.commit()
    db.refresh(s)
    return get_student(student_id, db, current_user)
