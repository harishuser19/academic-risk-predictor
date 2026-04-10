from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.intervention import InterventionType, InterventionStatus


class InterventionCreate(BaseModel):
    student_id: int
    intervention_type: InterventionType
    notes: Optional[str] = None
    scheduled_at: Optional[datetime] = None


class InterventionUpdate(BaseModel):
    status: Optional[InterventionStatus] = None
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None


class InterventionOut(BaseModel):
    id: int
    student_id: int
    mentor_id: int
    intervention_type: InterventionType
    status: InterventionStatus
    notes: Optional[str]
    scheduled_at: Optional[datetime]
    completed_at: Optional[datetime]
    alert_sent: bool
    created_at: datetime
    mentor_name: Optional[str] = None
    student_name: Optional[str] = None

    class Config:
        from_attributes = True


class GoalCreate(BaseModel):
    student_id: int
    title: str
    target_value: int
    current_value: int = 0
    metric: str
    week: Optional[int] = None


class GoalUpdate(BaseModel):
    current_value: Optional[int] = None
    is_completed: Optional[bool] = None


class GoalOut(BaseModel):
    id: int
    student_id: int
    title: str
    target_value: int
    current_value: int
    metric: str
    week: Optional[int]
    is_completed: bool
    created_at: datetime

    class Config:
        from_attributes = True
