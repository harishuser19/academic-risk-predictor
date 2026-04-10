"""
Backend Test Suite
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import Base, engine, get_db
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

TEST_DB_URL = "sqlite:///./test_academic_risk.db"
test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="module")
def client():
    Base.metadata.create_all(bind=test_engine)
    from app.services.seed import seed_database
    db = TestingSessionLocal()
    seed_database(db)
    db.close()
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=test_engine)


def get_token(client, email="mentor@college.edu", password="mentor123"):
    r = client.post("/api/auth/login", data={"username": email, "password": password})
    return r.json()["access_token"]


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


def test_login_admin(client):
    r = client.post("/api/auth/login", data={"username": "admin@college.edu", "password": "admin123"})
    assert r.status_code == 200
    assert r.json()["role"] == "admin"


def test_login_mentor(client):
    r = client.post("/api/auth/login", data={"username": "mentor@college.edu", "password": "mentor123"})
    assert r.status_code == 200
    assert r.json()["role"] == "mentor"


def test_login_student(client):
    r = client.post("/api/auth/login", data={"username": "student@college.edu", "password": "student123"})
    assert r.status_code == 200
    assert r.json()["role"] == "student"


def test_login_invalid(client):
    r = client.post("/api/auth/login", data={"username": "bad@email.com", "password": "wrong"})
    assert r.status_code == 401


def test_list_students(client):
    token = get_token(client)
    r = client.get("/api/students/", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert len(r.json()) > 0


def test_mentor_dashboard(client):
    token = get_token(client)
    r = client.get("/api/mentors/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    data = r.json()
    assert "summary" in data
    assert "high_risk_students" in data


def test_admin_dashboard(client):
    token = get_token(client, "admin@college.edu", "admin123")
    r = client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert "summary" in r.json()


def test_create_intervention(client):
    token = get_token(client)
    r = client.post("/api/interventions/",
                    json={"student_id": 1, "intervention_type": "check_in", "notes": "Test check-in"},
                    headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 201


def test_role_access_denied(client):
    token = get_token(client, "student@college.edu", "student123")
    r = client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 403
