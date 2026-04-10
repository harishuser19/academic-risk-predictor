from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class StudentBase(BaseModel):
    student_id: str
    department: Optional[str] = None
    semester: Optional[int] = 1
    attendance_percentage: Optional[float] = 75.0
    internal_score_avg: Optional[float] = 60.0
    assignment_submission_rate: Optional[float] = 80.0
    previous_semester_gpa: Optional[float] = 7.0
    lab_score_avg: Optional[float] = 65.0


class StudentCreate(StudentBase):
    user_id: int
    mentor_id: Optional[int] = None


class StudentUpdate(BaseModel):
    attendance_percentage: Optional[float] = None
    internal_score_avg: Optional[float] = None
    assignment_submission_rate: Optional[float] = None
    previous_semester_gpa: Optional[float] = None
    lab_score_avg: Optional[float] = None
    semester: Optional[int] = None
    mentor_id: Optional[int] = None


class RiskScoreOut(BaseModel):
    id: int
    score: float
    risk_level: str
    human_readable: Optional[str]
    shap_explanation: Optional[Dict[str, Any]]
    week_number: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True


class StudentOut(StudentBase):
    id: int
    user_id: int
    mentor_id: Optional[int]
    latest_risk_score: Optional[RiskScoreOut] = None
    name: Optional[str] = None
    email: Optional[str] = None

    class Config:
        from_attributes = True


class StudentListItem(BaseModel):
    id: int
    student_id: str
    name: str
    email: str
    department: Optional[str]
    semester: Optional[int]
    attendance_percentage: float
    internal_score_avg: float
    risk_score: Optional[float] = None
    risk_level: Optional[str] = None
    mentor_id: Optional[int] = None

    class Config:
        from_attributes = True
