import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys
import os
from datetime import date, time

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from main import app
from database import Base, get_db
from models import User, UserRole, Classroom, TimetableSlot, DayOfWeek, Location, Faculty
from auth import get_password_hash, create_access_token

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_classroom_avail.db"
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
    
    # Create test user
    u_stu = User(username="teststudent2", password_hash=get_password_hash("password"), role=UserRole.STUDENT)
    db.add(u_stu)
    db.commit()
    
    loc = Location(id=1, name="Building A", location_type="DEPARTMENT", x_coordinate=0.0, y_coordinate=0.0)
    db.add(loc)
    db.commit()
    
    room1 = Classroom(id=1, name="A101", capacity=30, location_id=loc.id)
    room2 = Classroom(id=2, name="A102", capacity=30, location_id=loc.id)
    db.add_all([room1, room2])
    db.commit()
    
    # MONDAY = 0
    # Create slots
    slot1 = TimetableSlot(
        classroom_id=room1.id,
        day_of_week=DayOfWeek.MONDAY,
        start_time=time(10, 0),
        end_time=time(12, 0),
        course_name="Math 101"
    )
    
    slot2 = TimetableSlot(
        classroom_id=room1.id,
        day_of_week=DayOfWeek.MONDAY,
        start_time=time(13, 0),
        end_time=time(15, 0),
        course_name="Physics 101"
    )
    
    # Adjoining slot
    slot3 = TimetableSlot(
        classroom_id=room2.id,
        day_of_week=DayOfWeek.MONDAY,
        start_time=time(9, 0),
        end_time=time(10, 0),
        course_name="Chem 101"
    )
    
    db.add_all([slot1, slot2, slot3])
    db.commit()
    
    yield db
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def student_token():
    return create_access_token(data={"sub": "teststudent2"})

def test_classroom_free(setup_db, student_token):
    # Monday at 09:00 -> A101 should be FREE, A102 should be OCCUPIED
    res = client.get(
        "/api/classrooms/availability?target_date=2024-01-01&target_time=09:30:00", # Jan 1 2024 was a Monday
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 2
    for room in data:
        if room["room"] == "A101":
            assert room["status"] == "FREE"
        if room["room"] == "A102":
            assert room["status"] == "OCCUPIED"
            assert room["course_name"] == "Chem 101"

def test_classroom_occupied(setup_db, student_token):
    # Monday at 11:00 -> A101 should be OCCUPIED
    res = client.get(
        "/api/classrooms/availability?target_date=2024-01-01&target_time=11:00:00",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    for room in data:
        if room["room"] == "A101":
            assert room["status"] == "OCCUPIED"

def test_classroom_exact_match(setup_db, student_token):
    # Monday at 10:00 -> A101 should be OCCUPIED (starts at 10:00)
    # A102 should be FREE (ends at 10:00)
    res = client.get(
        "/api/classrooms/availability?target_date=2024-01-01&target_time=10:00:00",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    for room in data:
        if room["room"] == "A101":
            assert room["status"] == "OCCUPIED"
        if room["room"] == "A102":
            assert room["status"] == "FREE"

def test_invalid_time_outside_operating_window(setup_db, student_token):
    res = client.get(
        "/api/classrooms/availability?target_date=2024-01-01&target_time=07:00:00",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res.status_code == 400
    
    res2 = client.get(
        "/api/classrooms/availability?target_date=2024-01-01&target_time=19:00:00",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res2.status_code == 400

def test_unauthenticated(setup_db):
    res = client.get("/api/classrooms/availability?target_date=2024-01-01&target_time=10:00:00")
    assert res.status_code == 401
