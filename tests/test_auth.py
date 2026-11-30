import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from main import app
from database import Base, get_db
from models import User, UserRole
from auth import get_password_hash

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_auth.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    password = get_password_hash("password123")
    u1 = User(username="student1", password_hash=password, role=UserRole.STUDENT)
    u2 = User(username="faculty1", password_hash=password, role=UserRole.FACULTY)
    u3 = User(username="manager1", password_hash=password, role=UserRole.MANAGER)
    db.add_all([u1, u2, u3])
    db.commit()
    
    yield db
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)

def test_login_success(setup_db):
    res = client.post("/token", data={"username": "student1", "password": "password123"})
    assert res.status_code == 200
    assert "access_token" in res.json()

def test_login_invalid(setup_db):
    res = client.post("/token", data={"username": "student1", "password": "wrong"})
    assert res.status_code == 401

def test_student_dashboard_access(setup_db):
    token = client.post("/token", data={"username": "student1", "password": "password123"}).json()["access_token"]
    res = client.get("/api/student/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200

def test_student_manager_denied(setup_db):
    token = client.post("/token", data={"username": "student1", "password": "password123"}).json()["access_token"]
    res = client.get("/api/manager/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 403

def test_manager_dashboard_access(setup_db):
    token = client.post("/token", data={"username": "manager1", "password": "password123"}).json()["access_token"]
    res = client.get("/api/manager/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
