import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from main import app
from database import Base, get_db
from models import User, UserRole, Faculty, FacultyStatus, FacultyStatusEnum, Location, Department
from auth import get_password_hash, create_access_token

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_faculty.db"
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
    
    # Create test users
    u_fac = User(username="testfaculty", password_hash=get_password_hash("password"), role=UserRole.FACULTY)
    u_fac2 = User(username="testfaculty2", password_hash=get_password_hash("password"), role=UserRole.FACULTY)
    u_stu = User(username="teststudent", password_hash=get_password_hash("password"), role=UserRole.STUDENT)
    db.add_all([u_fac, u_fac2, u_stu])
    db.commit()
    
    # Create dependent records
    dept = Department(name="Computer Science")
    db.add(dept)
    
    loc1 = Location(id=1, name="Lab 1", location_type="LAB", x_coordinate=1.0, y_coordinate=1.0)
    loc2 = Location(id=2, name="Lab 2", location_type="LAB", x_coordinate=2.0, y_coordinate=2.0)
    db.add_all([loc1, loc2])
    db.commit()
    
    # Create Faculty
    fac1 = Faculty(user_id=u_fac.id, name="Dr. Smith", department_id=dept.id)
    fac2 = Faculty(user_id=u_fac2.id, name="Dr. Jones", department_id=dept.id)
    db.add_all([fac1, fac2])
    db.commit()
    
    # Initial status
    fs1 = FacultyStatus(faculty_id=fac1.id, status=FacultyStatusEnum.FREE, location_id=loc1.id)
    db.add(fs1)
    db.commit()
    
    yield db
    app.dependency_overrides.clear()
    
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def faculty_token():
    return create_access_token(data={"sub": "testfaculty"})

@pytest.fixture
def faculty2_token():
    return create_access_token(data={"sub": "testfaculty2"})

@pytest.fixture
def student_token():
    return create_access_token(data={"sub": "teststudent"})

def test_faculty_profile_retrieval(setup_db, faculty_token):
    res = client.get("/api/faculty/me", headers={"Authorization": f"Bearer {faculty_token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "Dr. Smith"
    assert data["status"] == "FREE"
    assert data["location_id"] == 1

def test_valid_status_update(setup_db, faculty_token):
    res = client.patch(
        "/api/faculty/me", 
        json={"status": "BUSY", "location_id": 2},
        headers={"Authorization": f"Bearer {faculty_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "BUSY"
    assert data["location_id"] == 2

def test_invalid_status(setup_db, faculty_token):
    res = client.patch(
        "/api/faculty/me", 
        json={"status": "UNKNOWN_STATUS", "location_id": 1},
        headers={"Authorization": f"Bearer {faculty_token}"}
    )
    assert res.status_code == 400

def test_invalid_location(setup_db, faculty_token):
    res = client.patch(
        "/api/faculty/me", 
        json={"status": "FREE", "location_id": 999},
        headers={"Authorization": f"Bearer {faculty_token}"}
    )
    assert res.status_code == 400

def test_unauthenticated_update(setup_db):
    res = client.patch("/api/faculty/me", json={"status": "FREE", "location_id": 1})
    assert res.status_code == 401

def test_student_attempting_faculty_update(setup_db, student_token):
    res = client.patch(
        "/api/faculty/me", 
        json={"status": "FREE", "location_id": 1},
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res.status_code == 403

def test_faculty_attempting_another_faculty_update_fails_due_to_jwt(setup_db, faculty_token, faculty2_token):
    # JWT strictly binds "me" to current_user, so they can't specify another faculty's ID in the payload.
    # We test that faculty2 modifying "me" modifies faculty2.
    res = client.patch(
        "/api/faculty/me", 
        json={"status": "IN_CLASS", "location_id": 1},
        headers={"Authorization": f"Bearer {faculty2_token}"}
    )
    assert res.status_code == 200
    
    # Confirm it didn't modify faculty1
    res1 = client.get("/api/faculty/me", headers={"Authorization": f"Bearer {faculty_token}"})
    assert res1.json()["status"] == "BUSY" # Left over from previous test
    assert res1.json()["location_id"] == 2

def test_student_faculty_search(setup_db, student_token):
    res = client.get("/api/student/faculty-search?query=Smith", headers={"Authorization": f"Bearer {student_token}"})
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["name"] == "Dr. Smith"
    assert data[0]["status"] == "BUSY"
    assert data[0]["location_id"] == 2
