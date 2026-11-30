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
from models import User, UserRole, AuditoriumSlot, AuditoriumStatusEnum
from auth import get_password_hash, create_access_token

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_auditorium.db"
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
    u_mgr = User(username="testmanager", password_hash=get_password_hash("password"), role=UserRole.MANAGER)
    u_stu = User(username="teststudent", password_hash=get_password_hash("password"), role=UserRole.STUDENT)
    db.add_all([u_mgr, u_stu])
    db.commit()
    
    yield db
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def manager_token():
    return create_access_token(data={"sub": "testmanager"})

@pytest.fixture
def student_token():
    return create_access_token(data={"sub": "teststudent"})

def test_add_booking_success(setup_db, manager_token):
    res = client.post(
        "/api/auditorium/booking",
        json={
            "date": "2024-05-01",
            "start_time": "10:00:00",
            "end_time": "12:00:00",
            "note": "Seminar",
            "status": "BOOKED"
        },
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 200

def test_add_booking_invalid_time(setup_db, manager_token):
    res = client.post(
        "/api/auditorium/booking",
        json={
            "date": "2024-05-01",
            "start_time": "07:00:00", # outside window
            "end_time": "09:00:00",
            "status": "BOOKED"
        },
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 400

def test_add_booking_overlap(setup_db, manager_token):
    res = client.post(
        "/api/auditorium/booking",
        json={
            "date": "2024-05-01",
            "start_time": "11:00:00", # overlaps with 10:00-12:00
            "end_time": "13:00:00",
            "status": "BOOKED"
        },
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 400

def test_add_booking_adjacent(setup_db, manager_token):
    res = client.post(
        "/api/auditorium/booking",
        json={
            "date": "2024-05-01",
            "start_time": "12:00:00", # exact boundary, allowed
            "end_time": "14:00:00",
            "status": "BOOKED"
        },
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 200

def test_get_schedule(setup_db, student_token):
    res = client.get(
        "/api/auditorium/schedule?target_date=2024-05-01",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 2 # 10-12 and 12-14

def test_student_write_access_denied(setup_db, student_token):
    res = client.post(
        "/api/auditorium/booking",
        json={
            "date": "2024-05-02",
            "start_time": "10:00:00",
            "end_time": "12:00:00",
            "status": "BOOKED"
        },
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert res.status_code == 403

def test_mark_holiday_no_conflict(setup_db, manager_token):
    res = client.post(
        "/api/auditorium/holiday?target_date=2024-05-02",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 200
    
def test_book_on_holiday_fails(setup_db, manager_token):
    res = client.post(
        "/api/auditorium/booking",
        json={
            "date": "2024-05-02",
            "start_time": "10:00:00",
            "end_time": "12:00:00",
            "status": "BOOKED"
        },
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 400
    
def test_mark_holiday_conflict(setup_db, manager_token):
    # Try marking May 1st (which has bookings) as holiday
    res = client.post(
        "/api/auditorium/holiday?target_date=2024-05-01",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 400

def test_delete_booking(setup_db, manager_token):
    # Find the id of the 12:00 booking
    res_get = client.get(
        "/api/auditorium/schedule?target_date=2024-05-01",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    data = res_get.json()
    slot_to_delete = next(s["id"] for s in data if s["start_time"] == "12:00:00")
    
    res = client.delete(
        f"/api/auditorium/booking/{slot_to_delete}",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert res.status_code == 200
    
    res_get_after = client.get(
        "/api/auditorium/schedule?target_date=2024-05-01",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert len(res_get_after.json()) == 1
