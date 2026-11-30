import os
import sys
import json
import argparse
from datetime import time, date

# Add the parent directory to sys.path to import backend modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import engine, SessionLocal, Base
from models import (
    User, UserRole, Department, Location, Faculty, FacultyStatus, FacultyStatusEnum,
    Edge, Classroom, TimetableSlot, DayOfWeek, AuditoriumSlot, AuditoriumStatusEnum
)
from auth import get_password_hash

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
DEMO_DIR = os.path.join(os.path.dirname(__file__), "demo_data")

def load_json(directory, filename):
    filepath = os.path.join(directory, filename)
    if not os.path.exists(filepath):
        return []
    with open(filepath, 'r') as f:
        return json.load(f)

def seed_db(is_demo=False):
    prefix = "demo_" if is_demo else "vit_"
    base_dir = DEMO_DIR if is_demo else DATA_DIR
    
    print(f"Initializing database. Mode: {'DEMO' if is_demo else 'VIT Bibwewadi'}...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        # Users - DEMO ACCOUNTS ONLY (Retained for application access)
        demo_password = get_password_hash("password123")
        u1 = User(username="student1", password_hash=demo_password, role=UserRole.STUDENT)
        u2 = User(username="faculty1", password_hash=demo_password, role=UserRole.FACULTY)
        u3 = User(username="manager1", password_hash=demo_password, role=UserRole.MANAGER)
        db.add_all([u1, u2, u3])
        db.commit()

        # Load Departments
        departments_data = load_json(base_dir, f"{prefix}departments.json")
        dept_map = {}
        for d in departments_data:
            dept = Department(name=d["name"])
            db.add(dept)
            db.commit()
            dept_map[d["id"]] = dept

        # Load Locations
        locations_data = load_json(base_dir, f"{prefix}locations.json")
        loc_map = {}
        for l in locations_data:
            loc = Location(
                name=l["name"],
                location_type=l["location_type"].upper(),
                x_coordinate=float(l["x_coordinate"]),
                y_coordinate=float(l["y_coordinate"])
            )
            db.add(loc)
            db.commit()
            loc_map[l["id"]] = loc

        # Load Edges
        edges_data = load_json(base_dir, f"{prefix}edges.json")
        for e in edges_data:
            edge1 = Edge(
                source_id=loc_map[e["source_id"]].id,
                destination_id=loc_map[e["destination_id"]].id,
                distance=float(e["distance"]),
                crowd_factor=1.0,
                delay_factor=0.0,
                accessibility_penalty=0.0,
                is_open=True
            )
            edge2 = Edge(
                source_id=loc_map[e["destination_id"]].id,
                destination_id=loc_map[e["source_id"]].id,
                distance=float(e["distance"]),
                crowd_factor=1.0,
                delay_factor=0.0,
                accessibility_penalty=0.0,
                is_open=True
            )
            db.add_all([edge1, edge2])
        db.commit()

        # Faculty & Status
        if 1 in dept_map:
            f1 = Faculty(user_id=u2.id, name="Dr. Smith", department_id=dept_map[1].id)
            db.add(f1)
            db.commit()

            if 2 in loc_map:
                fs1 = FacultyStatus(faculty_id=f1.id, status=FacultyStatusEnum.FREE, location_id=loc_map[2].id)
                db.add(fs1)
                db.commit()

        # Load Classrooms
        classrooms_data = load_json(base_dir, f"{prefix}classrooms.json")
        room_map = {}
        for c in classrooms_data:
            loc_id = c.get("building_id") or c.get("location_id")
            room = Classroom(
                name=f"Room {c['room_number']}",
                capacity=c["capacity"],
                location_id=loc_map[loc_id].id
            )
            db.add(room)
            db.commit()
            room_map[c["id"]] = room

        # Load Timetable
        timetable_data = load_json(base_dir, f"{prefix}timetable.json")
        for t in timetable_data:
            day_str = t.get("day") or t.get("day_of_week")
            slot = TimetableSlot(
                classroom_id=room_map[t["classroom_id"]].id,
                faculty_id=f1.id, 
                day_of_week=DayOfWeek[day_str.upper()],
                start_time=time.fromisoformat(t["start_time"]),
                end_time=time.fromisoformat(t["end_time"]),
                course_name=t.get("course_name", "Unknown Course")
            )
            db.add(slot)
        db.commit()

        print(f"Data imported successfully! {'DEMO' if is_demo else 'VIT Bibwewadi'} mode active.")
    except Exception as e:
        print(f"Error during import: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Import data into campus.db")
    parser.add_argument("--demo", action="store_true", help="Load semantic demo data")
    args = parser.parse_args()
    
    seed_db(is_demo=args.demo)
