import pytest
from datetime import time, date, datetime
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
    TimetableSlot, DayOfWeek, TeachingType, Edge
)
from auth import get_password_hash, create_access_token
from services.timetable import calculate_end_time, get_available_classrooms_for_slot

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_e2e_scenario.db"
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
def setup_e2e_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()

    # Create users
    pw = get_password_hash("password123")
    u_fac = User(username="dr_amit_kulkarni", password_hash=pw, role=UserRole.FACULTY)
    u_fac2 = User(username="prof_neha_deshmukh", password_hash=pw, role=UserRole.FACULTY)
    u_stu = User(username="student_rahul", password_hash=pw, role=UserRole.STUDENT)
    db.add_all([u_fac, u_fac2, u_stu])
    db.commit()

    dept = Department(name="Computer Engineering")
    db.add(dept)
    db.commit()

    # Locations
    gate = Location(id=1, name="Main Gate", location_type="GATE", x_coordinate=2.0, y_coordinate=1.0)
    b1 = Location(id=2, name="Building 1 — DESH", location_type="BUILDING", building_number=1, x_coordinate=4.0, y_coordinate=3.0)
    b2 = Location(id=3, name="Building 2 — CSE (DS)", location_type="BUILDING", building_number=2, x_coordinate=8.0, y_coordinate=3.0)
    b3 = Location(id=4, name="Building 3 — CSE (AI)", location_type="BUILDING", building_number=3, x_coordinate=8.0, y_coordinate=7.0)
    b4 = Location(id=5, name="Building 4 — CSE-AIML", location_type="BUILDING", building_number=4, x_coordinate=4.0, y_coordinate=7.0)
    db.add_all([gate, b1, b2, b3, b4])
    db.commit()

    # Edges
    edges = [
        Edge(source_id=gate.id, destination_id=b1.id, distance=4.0, is_open=True),
        Edge(source_id=b1.id, destination_id=b2.id, distance=4.0, is_open=True),
        Edge(source_id=b2.id, destination_id=b3.id, distance=4.0, is_open=True),
        Edge(source_id=b3.id, destination_id=b4.id, distance=4.0, is_open=True),
    ]
    db.add_all(edges)
    db.commit()

    # Classrooms in Building 3 (CSE AI): 3101, 3102, 3201, 3202, 3203
    r3101 = Classroom(id=1, name="3101", building_number=3, floor=1, capacity=60, location_id=b3.id)
    r3102 = Classroom(id=2, name="3102", building_number=3, floor=1, capacity=45, location_id=b3.id)
    r3201 = Classroom(id=3, name="3201", building_number=3, floor=2, capacity=60, location_id=b3.id)
    r3202 = Classroom(id=4, name="3202", building_number=3, floor=2, capacity=45, location_id=b3.id)
    r3203 = Classroom(id=5, name="3203", building_number=3, floor=2, capacity=30, location_id=b3.id)
    db.add_all([r3101, r3102, r3201, r3202, r3203])
    db.commit()

    fac1 = Faculty(id=1, user_id=u_fac.id, name="Dr. Amit Kulkarni", department_id=dept.id)
    fac2 = Faculty(id=2, user_id=u_fac2.id, name="Prof. Neha Deshmukh", department_id=dept.id)
    db.add_all([fac1, fac2])
    db.commit()

    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists("./test_e2e_scenario.db"):
        try:
            os.remove("./test_e2e_scenario.db")
        except:
            pass

def test_complete_section_31_lifecycle():
    # 1. FACULTY LOGIN
    login_res = client.post("/token", data={"username": "dr_amit_kulkarni", "password": "password123"})
    assert login_res.status_code == 200
    fac_token = login_res.json()["access_token"]
    assert login_res.json()["role"] == "FACULTY"

    # 2. FACULTY CHECKS DURATION: LESSON 10:00 -> 11:00
    test_date = "2026-10-25"
    assert calculate_end_time(time(10, 0), "LESSON") == time(11, 0)

    # 3. SELECT BUILDING 3 (CSE AI) & GET AVAILABLE ROOMS
    avail_res = client.get(
        f"/api/available-classrooms?target_date={test_date}&start_time=10:00:00&building_number=3&teaching_type=LESSON",
        headers={"Authorization": f"Bearer {fac_token}"}
    )
    assert avail_res.status_code == 200
    avail_data = avail_res.json()
    assert avail_data["available_count"] == 5
    avail_room_names = [r["name"] for r in avail_data["available_rooms"]]
    assert "3201" in avail_room_names

    # 4. SELECT 3201 & CREATE TIMETABLE (Data Structures, 10:00-11:00)
    create_res = client.post(
        "/api/timetable",
        headers={"Authorization": f"Bearer {fac_token}"},
        json={
            "date": test_date,
            "start_time": "10:00:00",
            "teaching_type": "LESSON",
            "building_number": 3,
            "classroom_id": 3, # Room 3201
            "course_name": "Data Structures"
        }
    )
    assert create_res.status_code == 200
    created = create_res.json()
    assert created["classroom_name"] == "3201"
    assert created["teaching_type"] == "LESSON"
    assert created["start_time"] == "10:00"
    assert created["end_time"] == "11:00"

    # 5. STUDENT LOGIN
    stu_login = client.post("/token", data={"username": "student_rahul", "password": "password123"})
    assert stu_login.status_code == 200
    stu_token = stu_login.json()["access_token"]

    # 6. STUDENT FINDS FACULTY -> SELECT DR. AMIT KULKARNI
    fac_list_res = client.get("/api/faculty?query=Amit", headers={"Authorization": f"Bearer {stu_token}"})
    assert fac_list_res.status_code == 200
    fac_list = fac_list_res.json()
    assert len(fac_list) >= 1
    amit = fac_list[0]
    assert amit["name"] == "Dr. Amit Kulkarni"

    # 7. INSPECT SCHEDULE DETAILS FOR DR. AMIT KULKARNI
    schedule_res = client.get(
        f"/api/faculty/{amit['id']}/schedule?target_date={test_date}",
        headers={"Authorization": f"Bearer {stu_token}"}
    )
    assert schedule_res.status_code == 200
    sched = schedule_res.json()
    assert len(sched) == 1
    assert sched[0]["course_name"] == "Data Structures"
    assert sched[0]["teaching_type"] == "LESSON"
    assert sched[0]["room"] == "3201"
    assert sched[0]["start_time"] == "10:00"
    assert sched[0]["end_time"] == "11:00"

    # 8. NAVIGATE HERE: GET NAVIGATION ROUTE TO FACULTY LOCATION
    dest_loc_id = sched[0]["location_id"] # Building 3 (CSE AI)
    route_res = client.get(
        f"/api/navigation/route?source_id=1&destination_id={dest_loc_id}",
        headers={"Authorization": f"Bearer {stu_token}"}
    )
    assert route_res.status_code == 200
    route_data = route_res.json()
    assert route_data["reachable"] is True
    assert 1 in route_data["path_ids"] # Main gate
    assert dest_loc_id in route_data["path_ids"] # Building 3

    # 9. ROOM CONFLICT TEST: ANOTHER FACULTY ATTEMPTS TO BOOK 3201 AT SAME TIME
    login_fac2 = client.post("/token", data={"username": "prof_neha_deshmukh", "password": "password123"})
    fac2_token = login_fac2.json()["access_token"]

    conflict_res = client.post(
        "/api/timetable",
        headers={"Authorization": f"Bearer {fac2_token}"},
        json={
            "date": test_date,
            "start_time": "10:00:00",
            "teaching_type": "LESSON",
            "building_number": 3,
            "classroom_id": 3, # Room 3201 already booked
            "course_name": "Operating Systems"
        }
    )
    assert conflict_res.status_code == 400
    err_detail = conflict_res.json()["detail"]
    assert "already booked" in err_detail or "occupied" in err_detail

    # Check that available alternatives can be fetched
    avail_alt_res = client.get(
        f"/api/available-classrooms?target_date={test_date}&start_time=10:00:00&building_number=3&teaching_type=LESSON",
        headers={"Authorization": f"Bearer {fac2_token}"}
    )
    alt_rooms = [r["name"] for r in avail_alt_res.json()["available_rooms"]]
    assert "3201" not in alt_rooms
    assert "3101" in alt_rooms
    assert "3102" in alt_rooms
    assert "3202" in alt_rooms
    assert "3203" in alt_rooms

    # 10. FACULTY SCHEDULE CONFLICT TEST: DR. AMIT KULKARNI TRIES OVERLAPPING CLASS
    fac_conflict_res = client.post(
        "/api/timetable",
        headers={"Authorization": f"Bearer {fac_token}"},
        json={
            "date": test_date,
            "start_time": "10:30:00",
            "teaching_type": "LESSON",
            "building_number": 3,
            "classroom_id": 2, # Different room (3102) but overlapping time!
            "course_name": "Machine Learning"
        }
    )
    assert fac_conflict_res.status_code == 400
    fac_err = fac_conflict_res.json()["detail"]
    assert "You already have a class scheduled during this time" in fac_err
