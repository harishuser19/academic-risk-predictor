import enum
from sqlalchemy import Column, Integer, String, Enum, ForeignKey, DateTime, Text, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class InterventionType(str, enum.Enum):
    check_in = "check_in"
    send_resources = "send_resources"
    flag_counseling = "flag_counseling"
    academic_plan = "academic_plan"
    parent_meeting = "parent_meeting"


class InterventionStatus(str, enum.Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"


class Intervention(Base):
    __tablename__ = "interventions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    mentor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    intervention_type = Column(Enum(InterventionType), nullable=False)
    status = Column(Enum(InterventionStatus), default=InterventionStatus.pending)
    notes = Column(Text, nullable=True)
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    alert_sent = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    student = relationship("Student", back_populates="interventions")
    mentor = relationship("User", back_populates="interventions_given", foreign_keys=[mentor_id])


class Goal(Base):
    __tablename__ = "goals"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    title = Column(String(200), nullable=False)
    target_value = Column(Integer, nullable=False)   # e.g. 85 (%)
    current_value = Column(Integer, default=0)
    metric = Column(String(50))                       # "attendance", "score", "submission"
    week = Column(Integer)
    is_completed = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    student = relationship("Student", back_populates="goals")
