from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    student_id = Column(String(20), unique=True, index=True)  # e.g. "STU001"
    department = Column(String(100))
    semester = Column(Integer, default=1)
    mentor_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Academic metrics
    attendance_percentage = Column(Float, default=75.0)
    internal_score_avg = Column(Float, default=60.0)
    assignment_submission_rate = Column(Float, default=80.0)
    previous_semester_gpa = Column(Float, default=7.0)
    lab_score_avg = Column(Float, default=65.0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="student_profile", foreign_keys=[user_id])
    mentor = relationship("User", foreign_keys=[mentor_id])
    risk_scores = relationship("RiskScore", back_populates="student", order_by="RiskScore.created_at")
    interventions = relationship("Intervention", back_populates="student")
    goals = relationship("Goal", back_populates="student")


class RiskScore(Base):
    __tablename__ = "risk_scores"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    score = Column(Float, nullable=False)           # 0–100
    risk_level = Column(String(10), nullable=False)  # low/medium/high
    shap_explanation = Column(JSON)                  # dict of feature contributions
    human_readable = Column(String(500))             # "Attendance dropped 28%..."
    week_number = Column(Integer)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    student = relationship("Student", back_populates="risk_scores")
