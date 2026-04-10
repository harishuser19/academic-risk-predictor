from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from passlib.context import CryptContext
from app.database import get_db
from app.auth.rbac import require_admin
from app.models.user import User, UserRole
from app.models.student import Student, RiskScore
from app.schemas.auth import UserOut, RegisterRequest

router = APIRouter()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


@router.get("/dashboard")
def admin_dashboard(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    total_users = db.query(User).count()
    total_students = db.query(Student).count()
    total_mentors = db.query(User).filter(User.role == UserRole.mentor).count()

    latest_scores = []
    students = db.query(Student).all()
    high_risk = medium_risk = low_risk = 0
    for s in students:
        latest = db.query(RiskScore).filter(
            RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
        if latest:
            if latest.risk_level == "high":   high_risk += 1
            elif latest.risk_level == "medium": medium_risk += 1
            else:                               low_risk += 1

    return {
        "summary": {
            "total_users": total_users,
            "total_students": total_students,
            "total_mentors": total_mentors,
            "high_risk": high_risk,
            "medium_risk": medium_risk,
            "low_risk": low_risk,
        }
    }


@router.get("/users", response_model=List[UserOut])
def list_users(role: Optional[str] = None, db: Session = Depends(get_db),
               current_user: User = Depends(require_admin)):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.all()


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(payload: RegisterRequest, db: Session = Depends(get_db),
                current_user: User = Depends(require_admin)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    user = User(
        name=payload.name, email=payload.email,
        hashed_password=pwd_context.hash(payload.password),
        role=payload.role, phone=payload.phone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}


@router.patch("/users/{user_id}/toggle-active", response_model=UserOut)
def toggle_active(user_id: int, db: Session = Depends(get_db),
                  current_user: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    return user


@router.get("/stats/risk-distribution")
def risk_distribution(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    students = db.query(Student).all()
    dist = {"high": 0, "medium": 0, "low": 0, "departments": {}}
    for s in students:
        latest = db.query(RiskScore).filter(
            RiskScore.student_id == s.id).order_by(RiskScore.created_at.desc()).first()
        level = latest.risk_level if latest else "low"
        dist[level] = dist.get(level, 0) + 1
        dept = s.department or "Unknown"
        if dept not in dist["departments"]:
            dist["departments"][dept] = {"high": 0, "medium": 0, "low": 0}
        dist["departments"][dept][level] += 1
    return dist
