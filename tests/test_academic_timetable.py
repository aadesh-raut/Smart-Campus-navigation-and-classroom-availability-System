import pytest
from datetime import time, date, datetime, timedelta
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from main import app
from database import Base, get_db
from models import (
    User, UserRole, Faculty, Classroom, Location, Department, 
    TimetableSlot, DayOfWeek, TeachingType
)
from auth import get_password_hash, create_access_token
from services.timetable import (
    calculate_end_time, get_available_classrooms_for_slot, 
    create_timetable_entry, delete_timetable_entry,
    get_faculty_academic_profile
)

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_academic_timetable.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()

    # Create users
    u_fac = User(username="prof_kulkarni", password_hash=get_password_hash("password"), role=UserRole.FACULTY)
    u_fac2 = User(username="prof_deshmukh", password_hash=get_password_hash("password"), role=UserRole.FACULTY)
    u_stu = User(username="student_aryan", password_hash=get_password_hash("password"), role=UserRole.STUDENT)
    db.add_all([u_fac, u_fac2, u_stu])
    db.commit()

    dept = Department(name="Computer Engineering")
    db.add(dept)
    db.commit()

    # Academic Buildings: 1: DESH, 2: CSE (DS), 3: CSE (AI), 4: CSE-AIML
    b1 = Location(id=1, name="Building 1 — DESH", location_type="BUILDING", building_number=1, x_coordinate=4.0, y_coordinate=3.0)
    b2 = Location(id=2, name="Building 2 — CSE (DS)", location_type="BUILDING", building_number=2, x_coordinate=8.0, y_coordinate=3.0)
    b3 = Location(id=3, name="Building 3 — CSE (AI)", location_type="BUILDING", building_number=3, x_coordinate=8.0, y_coordinate=7.0)
    b4 = Location(id=4, name="Building 4 — CSE-AIML", location_type="BUILDING", building_number=4, x_coordinate=4.0, y_coordinate=7.0)
    db.add_all([b1, b2, b3, b4])
    db.commit()

    # Classrooms in Building 3: 3201, 3102, 3202, 3203
    r3201 = Classroom(id=1, name="3201", building_number=3, floor=2, capacity=60, location_id=b3.id)
    r3102 = Classroom(id=2, name="3102", building_number=3, floor=1, capacity=45, location_id=b3.id)
    r3202 = Classroom(id=3, name="3202", building_number=3, floor=2, capacity=45, location_id=b3.id)
    r3203 = Classroom(id=4, name="3203", building_number=3, floor=2, capacity=30, location_id=b3.id)
    db.add_all([r3201, r3102, r3202, r3203])
    db.commit()

    fac1 = Faculty(id=1, user_id=u_fac.id, name="Dr. Amit Kulkarni", department_id=dept.id)
    fac2 = Faculty(id=2, user_id=u_fac2.id, name="Prof. Neha Deshmukh", department_id=dept.id)
    db.add_all([fac1, fac2])
    db.commit()

    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists("./test_academic_timetable.db"):
        try:
            os.remove("./test_academic_timetable.db")
        except:
            pass

def test_duration_calculation():
    # LESSON = 1 hr
    assert calculate_end_time(time(10, 0), "LESSON") == time(11, 0)
    # LAB = 2 hrs
    assert calculate_end_time(time(10, 0), "LAB") == time(12, 0)
    # TUT = 2 hrs
    assert calculate_end_time(time(14, 0), "TUT") == time(16, 0)

    with pytest.raises(ValueError):
        calculate_end_time(time(10, 0), "INVALID_TYPE")

def test_available_classrooms_empty():
    db = TestingSessionLocal()
    avail = get_available_classrooms_for_slot(
        db=db,
        target_date=date(2026, 9, 1),
        start_time=time(10, 0),
        end_time=time(11, 0),
        building_number=3
    )
    # All 4 rooms in Building 3 should be free initially
    assert avail["available_count"] == 4
    assert avail["occupied_count"] == 0
    assert avail["recommended_room"]["name"] == "3201" # Highest capacity 60
    db.close()

def test_create_timetable_entry_success():
    db = TestingSessionLocal()
    result = create_timetable_entry(
        db=db,
        faculty_id=1, # Dr. Amit Kulkarni
        target_date=date(2026, 9, 1),
        start_time=time(10, 0),
        teaching_type="LESSON",
        building_number=3,
        classroom_id=1, # Room 3201
        course_name="Data Structures"
    )
    assert result["classroom_name"] == "3201"
    assert result["start_time"] == "10:00"
    assert result["end_time"] == "11:00"
    assert result["teaching_type"] == "LESSON"
    db.close()

def test_available_classrooms_after_booking():
    db = TestingSessionLocal()
    avail = get_available_classrooms_for_slot(
        db=db,
        target_date=date(2026, 9, 1),
        start_time=time(10, 0),
        end_time=time(11, 0),
        building_number=3
    )
    # Room 3201 is now occupied; 3102, 3202, 3203 are available!
    assert avail["occupied_count"] == 1
    assert avail["occupied_rooms"][0]["name"] == "3201"
    assert avail["occupied_rooms"][0]["course_name"] == "Data Structures"
    assert avail["occupied_rooms"][0]["occupied_by"] == "Dr. Amit Kulkarni"

    avail_names = [r["name"] for r in avail["available_rooms"]]
    assert "3102" in avail_names
    assert "3202" in avail_names
    assert "3203" in avail_names
    assert "3201" not in avail_names
    db.close()

def test_room_conflict_rejection():
    # Prof. Neha Deshmukh attempts to book Room 3201 at overlapping time (10:30 to 11:30 or 10:00 to 12:00)
    db = TestingSessionLocal()
    with pytest.raises(ValueError) as excinfo:
        create_timetable_entry(
            db=db,
            faculty_id=2, # Prof. Neha Deshmukh
            target_date=date(2026, 9, 1),
            start_time=time(10, 0),
            teaching_type="LESSON",
            building_number=3,
            classroom_id=1, # Room 3201
            course_name="Database Systems"
        )
    assert "Room 3201 is occupied" in str(excinfo.value)
    db.close()

def test_faculty_conflict_rejection():
    # Dr. Amit Kulkarni attempts to book another class during the same time (10:00 to 11:00) in Room 3102
    db = TestingSessionLocal()
    with pytest.raises(ValueError) as excinfo:
        create_timetable_entry(
            db=db,
            faculty_id=1, # Dr. Amit Kulkarni
            target_date=date(2026, 9, 1),
            start_time=time(10, 30),
            teaching_type="LESSON",
            building_number=3,
            classroom_id=2, # Room 3102
            course_name="Algorithms"
        )
    assert "You already have a class scheduled" in str(excinfo.value)
    db.close()

def test_faculty_academic_profile_in_progress():
    db = TestingSessionLocal()
    # At 10:30 on 2026-09-01, Dr. Amit Kulkarni is in class
    profile = get_faculty_academic_profile(
        db=db,
        faculty_id=1,
        query_date=date(2026, 9, 1),
        query_time=time(10, 30)
    )
    assert profile["academic_status"] == "IN PROGRESS"
    assert profile["current_class"]["subject"] == "Data Structures"
    assert profile["current_class"]["room"] == "3201"
    assert "Building 3 — CSE (AI), Room 3201" in profile["expected_location"]
    db.close()

def test_faculty_academic_profile_upcoming():
    db = TestingSessionLocal()
    # At 09:00 on 2026-09-01, class is upcoming
    profile = get_faculty_academic_profile(
        db=db,
        faculty_id=1,
        query_date=date(2026, 9, 1),
        query_time=time(9, 0)
    )
    assert profile["academic_status"] == "UPCOMING"
    assert profile["current_class"] is None
    assert profile["upcoming_class"]["subject"] == "Data Structures"
    assert profile["upcoming_class"]["room"] == "3201"
    assert "Expected in Building 3 — CSE (AI), Room 3201" in profile["expected_location"]
    db.close()

def test_api_available_buildings():
    token = create_access_token(data={"sub": "student_aryan"})
    res = client.get("/api/available-buildings", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    bldgs = res.json()
    assert len(bldgs) == 4
    nums = [b["building_number"] for b in bldgs]
    assert 1 in nums and 2 in nums and 3 in nums and 4 in nums

def test_api_available_classrooms():
    token = create_access_token(data={"sub": "prof_kulkarni"})
    res = client.get(
        "/api/available-classrooms?target_date=2026-09-01&start_time=10:00:00&building_number=3&teaching_type=LESSON",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["occupied_count"] == 1
    assert data["available_count"] == 3

def test_api_timetable_create_and_delete():
    # Prof. Neha Deshmukh books Room 3102 from 14:00 to 16:00 LAB
    token = create_access_token(data={"sub": "prof_deshmukh"})
    post_res = client.post(
        "/api/timetable",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "date": "2026-09-01",
            "start_time": "14:00:00",
            "teaching_type": "LAB",
            "building_number": 3,
            "classroom_id": 2,
            "course_name": "Operating Systems Lab"
        }
    )
    assert post_res.status_code == 200
    created = post_res.json()
    slot_id = created["id"]
    assert created["teaching_type"] == "LAB"
    assert created["end_time"] == "16:00"

    # Delete slot
    del_res = client.delete(f"/api/timetable/{slot_id}", headers={"Authorization": f"Bearer {token}"})
    assert del_res.status_code == 200
