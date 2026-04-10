from sqlalchemy.orm import Session
from passlib.context import CryptContext
from app.models.user import User, UserRole
from app.models.student import Student, RiskScore
from app.models.intervention import Intervention, Goal, InterventionType, InterventionStatus
from datetime import datetime, timedelta
import random

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def seed_database(db: Session):
    if db.query(User).count() > 0:
        return  # Already seeded

    # --- Create Admin ---
    admin = User(name="Admin User", email="admin@college.edu",
                 hashed_password=pwd_context.hash("admin123"), role=UserRole.admin, phone="+91-9000000001")
    db.add(admin)

    # --- Create Mentors ---
    mentor1 = User(name="Dr. Priya Sharma", email="mentor@college.edu",
                   hashed_password=pwd_context.hash("mentor123"), role=UserRole.mentor, phone="+91-9000000002")
    mentor2 = User(name="Prof. Arjun Nair", email="mentor2@college.edu",
                   hashed_password=pwd_context.hash("mentor123"), role=UserRole.mentor, phone="+91-9000000003")
    db.add_all([mentor1, mentor2])
    db.commit()
    db.refresh(mentor1)
    db.refresh(mentor2)

    # --- Create Students ---
    student_data = [
        ("Rahul Verma",    "student@college.edu",    "student123", 45.0, 38.0, 50.0, 5.2, 42.0),
        ("Sneha Patel",    "sneha@college.edu",       "student123", 82.0, 74.0, 88.0, 8.1, 76.0),
        ("Arjun Mehta",    "arjun@college.edu",       "student123", 58.0, 52.0, 60.0, 6.3, 55.0),
        ("Divya Krishnan", "divya@college.edu",       "student123", 91.0, 88.0, 95.0, 9.2, 90.0),
        ("Karan Singh",    "karan@college.edu",       "student123", 63.0, 61.0, 70.0, 7.0, 65.0),
        ("Meera Iyer",     "meera@college.edu",       "student123", 38.0, 33.0, 42.0, 4.8, 35.0),
        ("Vijay Kumar",    "vijay@college.edu",       "student123", 76.0, 70.0, 80.0, 7.8, 72.0),
        ("Ananya Bose",    "ananya@college.edu",      "student123", 55.0, 48.0, 55.0, 5.9, 50.0),
        ("Rohit Gupta",    "rohit@college.edu",       "student123", 88.0, 85.0, 92.0, 8.7, 87.0),
        ("Lakshmi Nair",   "lakshmi@college.edu",     "student123", 42.0, 40.0, 45.0, 5.0, 40.0),
    ]

    students = []
    for i, (name, email, pwd, att, score, sub, gpa, lab) in enumerate(student_data):
        u = User(name=name, email=email, hashed_password=pwd_context.hash(pwd),
                 role=UserRole.student, phone=f"+91-90000{10+i:04d}")
        db.add(u)
        db.commit()
        db.refresh(u)

        mentor = mentor1 if i < 5 else mentor2
        s = Student(
            user_id=u.id, student_id=f"STU{i+1:03d}",
            department="Computer Science" if i % 2 == 0 else "Electronics",
            semester=random.randint(3, 7), mentor_id=mentor.id,
            attendance_percentage=att, internal_score_avg=score,
            assignment_submission_rate=sub, previous_semester_gpa=gpa, lab_score_avg=lab,
        )
        db.add(s)
        db.commit()
        db.refresh(s)
        students.append(s)

    # --- Seed historical risk scores (12 weeks) ---
    for s in students:
        base_score = _compute_base_risk(s)
        for week in range(1, 13):
            noise = random.uniform(-5, 5)
            score = max(0, min(100, base_score + noise + (week * 0.5 if base_score > 60 else -week * 0.3)))
            level = "high" if score >= 70 else ("medium" if score >= 40 else "low")
            ts = datetime.utcnow() - timedelta(weeks=13 - week)
            rs = RiskScore(student_id=s.id, score=round(score, 1), risk_level=level,
                           human_readable=_make_explanation(s, score),
                           shap_explanation=_make_shap(s), week_number=week, created_at=ts)
            db.add(rs)

    # --- Seed some interventions ---
    interventions_seed = [
        (students[0].id, mentor1.id, InterventionType.flag_counseling, InterventionStatus.completed,
         "Student struggling significantly. Counseling session arranged."),
        (students[0].id, mentor1.id, InterventionType.check_in,        InterventionStatus.completed,
         "Weekly check-in completed, noted improvement in attitude."),
        (students[5].id, mentor1.id, InterventionType.send_resources,  InterventionStatus.in_progress,
         "Shared study material links for missed lectures."),
        (students[2].id, mentor1.id, InterventionType.academic_plan,   InterventionStatus.pending,
         "Academic improvement plan to be drafted."),
        (students[9].id, mentor2.id, InterventionType.parent_meeting,  InterventionStatus.pending,
         "Parent meeting scheduled for next week."),
    ]
    for student_id, mentor_id, itype, status, notes in interventions_seed:
        db.add(Intervention(student_id=student_id, mentor_id=mentor_id,
                            intervention_type=itype, status=status, notes=notes,
                            created_at=datetime.utcnow() - timedelta(days=random.randint(1, 30))))

    # --- Seed goals for first student ---
    goals_seed = [
        (students[0].id, "Raise attendance to 75%", 75, 45, "attendance", 14),
        (students[0].id, "Score 50+ in internals",  50, 38, "score",      14),
        (students[1].id, "Maintain 90% attendance", 90, 82, "attendance", 14),
        (students[3].id, "Score 9+ GPA",            90, 88, "score",      14),
    ]
    for (sid, title, target, current, metric, week) in goals_seed:
        db.add(Goal(student_id=sid, title=title, target_value=target,
                    current_value=current, metric=metric, week=week))

    db.commit()
    print("✅ Database seeded successfully")


def _compute_base_risk(s: Student) -> float:
    att_risk = max(0, (75 - s.attendance_percentage) * 1.2)
    score_risk = max(0, (60 - s.internal_score_avg) * 0.8)
    sub_risk = max(0, (80 - s.assignment_submission_rate) * 0.5)
    return min(100, att_risk + score_risk + sub_risk)


def _make_explanation(s: Student, score: float) -> str:
    reasons = []
    if s.attendance_percentage < 60:
        reasons.append(f"attendance critically low at {s.attendance_percentage:.0f}%")
    if s.internal_score_avg < 50:
        reasons.append(f"internal scores below passing ({s.internal_score_avg:.0f}/100)")
    if s.assignment_submission_rate < 60:
        reasons.append(f"only {s.assignment_submission_rate:.0f}% assignments submitted")
    if not reasons:
        reasons.append("metrics within acceptable range")
    return f"Risk score {score:.0f}/100 — {'; '.join(reasons)}."


def _make_shap(s: Student) -> dict:
    return {
        "attendance_percentage":      round((75 - s.attendance_percentage) * 0.4, 2),
        "internal_score_avg":         round((60 - s.internal_score_avg) * 0.3, 2),
        "assignment_submission_rate": round((80 - s.assignment_submission_rate) * 0.2, 2),
        "previous_semester_gpa":      round((7 - s.previous_semester_gpa) * 0.1, 2),
        "lab_score_avg":              round((65 - s.lab_score_avg) * 0.1, 2),
    }
