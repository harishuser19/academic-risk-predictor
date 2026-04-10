from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.database import get_db
from app.auth.rbac import require_mentor, get_current_user
from app.models.user import User
from app.models.student import Student
from app.models.intervention import Intervention, Goal
from app.schemas.intervention import (
    InterventionCreate, InterventionUpdate, InterventionOut,
    GoalCreate, GoalUpdate, GoalOut
)

router = APIRouter()


# ─── Interventions ────────────────────────────────────────────────────────────

@router.post("/", response_model=InterventionOut, status_code=201)
def create_intervention(payload: InterventionCreate, db: Session = Depends(get_db),
                        current_user: User = Depends(require_mentor)):
    s = db.query(Student).filter(Student.id == payload.student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")
    intervention = Intervention(
        student_id=payload.student_id,
        mentor_id=current_user.id,
        intervention_type=payload.intervention_type,
        notes=payload.notes,
        scheduled_at=payload.scheduled_at,
    )
    db.add(intervention)
    db.commit()
    db.refresh(intervention)
    out = InterventionOut.from_orm(intervention)
    out.mentor_name = current_user.name
    out.student_name = s.user.name
    return out


@router.get("/", response_model=List[InterventionOut])
def list_interventions(student_id: int = None, db: Session = Depends(get_db),
                       current_user: User = Depends(require_mentor)):
    query = db.query(Intervention).filter(Intervention.mentor_id == current_user.id)
    if student_id:
        query = query.filter(Intervention.student_id == student_id)
    interventions = query.order_by(Intervention.created_at.desc()).all()
    result = []
    for i in interventions:
        out = InterventionOut.from_orm(i)
        out.mentor_name = i.mentor.name
        out.student_name = i.student.user.name
        result.append(out)
    return result


@router.get("/{intervention_id}", response_model=InterventionOut)
def get_intervention(intervention_id: int, db: Session = Depends(get_db),
                     current_user: User = Depends(require_mentor)):
    i = db.query(Intervention).filter(Intervention.id == intervention_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Intervention not found")
    out = InterventionOut.from_orm(i)
    out.mentor_name = i.mentor.name
    out.student_name = i.student.user.name
    return out


@router.patch("/{intervention_id}", response_model=InterventionOut)
def update_intervention(intervention_id: int, payload: InterventionUpdate,
                        db: Session = Depends(get_db),
                        current_user: User = Depends(require_mentor)):
    i = db.query(Intervention).filter(Intervention.id == intervention_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Intervention not found")
    for field, value in payload.dict(exclude_none=True).items():
        setattr(i, field, value)
    if payload.status and payload.status.value == "completed" and not i.completed_at:
        i.completed_at = datetime.utcnow()
    db.commit()
    db.refresh(i)
    out = InterventionOut.from_orm(i)
    out.mentor_name = i.mentor.name
    out.student_name = i.student.user.name
    return out


@router.delete("/{intervention_id}")
def delete_intervention(intervention_id: int, db: Session = Depends(get_db),
                        current_user: User = Depends(require_mentor)):
    i = db.query(Intervention).filter(Intervention.id == intervention_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Intervention not found")
    db.delete(i)
    db.commit()
    return {"message": "Intervention deleted"}


# ─── Goals ────────────────────────────────────────────────────────────────────

@router.post("/goals", response_model=GoalOut, status_code=201)
def create_goal(payload: GoalCreate, db: Session = Depends(get_db),
                current_user: User = Depends(require_mentor)):
    goal = Goal(**payload.dict())
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.get("/goals/student/{student_id}", response_model=List[GoalOut])
def student_goals(student_id: int, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_user)):
    return db.query(Goal).filter(Goal.student_id == student_id).all()


@router.patch("/goals/{goal_id}", response_model=GoalOut)
def update_goal(goal_id: int, payload: GoalUpdate, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    goal = db.query(Goal).filter(Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    for field, value in payload.dict(exclude_none=True).items():
        setattr(goal, field, value)
    if goal.current_value >= goal.target_value:
        goal.is_completed = True
    db.commit()
    db.refresh(goal)
    return goal
