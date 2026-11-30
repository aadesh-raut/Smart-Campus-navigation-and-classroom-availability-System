import os
import uuid
import shutil
from fastapi import FastAPI, Depends, File, UploadFile, Form, HTTPException, status
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import engine, get_db, Base
import models

# Create tables if not exists
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Smart Campus System API")

# Ensure uploads directory exists and mount static files
os.makedirs("uploads/events", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Configure CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1):\d+$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    return {"status": "ok", "message": "Backend is running"}

@app.get("/db-check")
def db_check(db: Session = Depends(get_db)):
    try:
        # A simple query to check the database connection
        db.execute(text("SELECT 1"))
        return {"status": "ok", "message": "Database connected successfully (SQLite)"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

from fastapi.security import OAuth2PasswordRequestForm
from fastapi import HTTPException, status
from auth import verify_password, create_access_token, get_current_user, RoleChecker
from sqlalchemy import text, or_, func
from models import User, UserRole, Faculty

@app.post("/token")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    clean_identifier = form_data.username.strip() if form_data.username else ""
    
    # 1. Match by username or email (case-insensitive & trimmed)
    user = db.query(User).filter(
        or_(
            func.lower(User.username) == clean_identifier.lower(),
            func.lower(User.email) == clean_identifier.lower()
        )
    ).first()

    # 2. If not found, match by faculty member name or variations
    if not user:
        fac = db.query(Faculty).filter(
            or_(
                func.lower(Faculty.name) == clean_identifier.lower(),
                func.lower(Faculty.email) == clean_identifier.lower(),
                func.lower(Faculty.name) == f"dr. {clean_identifier.lower()}",
                func.lower(Faculty.name) == f"prof. {clean_identifier.lower()}"
            )
        ).first()
        if fac and fac.user:
            user = fac.user

    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username, email, or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.username})
    return {
        "access_token": access_token, 
        "token_type": "bearer", 
        "role": user.role.value,
        "username": user.username
    }

@app.get("/me")
def read_users_me(current_user: User = Depends(get_current_user)):
    return {"username": current_user.username, "role": current_user.role.value}

# Protected Routes
require_student = RoleChecker([UserRole.STUDENT])
require_faculty = RoleChecker([UserRole.FACULTY])
require_manager = RoleChecker([UserRole.MANAGER])

@app.get("/api/student/dashboard")
def student_dashboard(current_user: User = Depends(require_student)):
    return {"message": "Welcome to Student Dashboard", "user": current_user.username}

@app.get("/api/faculty/dashboard")
def faculty_dashboard(current_user: User = Depends(require_faculty)):
    return {"message": "Welcome to Faculty Dashboard", "user": current_user.username}

@app.get("/api/manager/dashboard")
def manager_dashboard(current_user: User = Depends(require_manager)):
    return {"message": "Welcome to Manager Dashboard", "user": current_user.username}

# Phase 4: Navigation Graph Foundation Endpoints
from services.navigation import get_locations, get_edges, build_graph

@app.get("/api/navigation/locations")
def api_get_locations(db: Session = Depends(get_db)):
    locations = get_locations(db)
    return [{
        "id": loc.id,
        "name": loc.name,
        "type": loc.location_type,
        "location_type": loc.location_type,
        "building_number": loc.building_number,
        "building_name": (
            loc.name if loc.location_type == "BUILDING"
            else "Building 3 — CSE (AI)" if "Seminar" in loc.name
            else "Special Facilities" if loc.location_type in ["AUDITORIUM", "SEMINAR_HALL"]
            else "Campus Grounds"
        ),
        "x": loc.x_coordinate,
        "y": loc.y_coordinate,
        "capacity": loc.capacity,
        "description": loc.description,
        "icon": loc.icon,
        "status": loc.status or "AVAILABLE",
        "available_spaces": loc.available_spaces,
        "total_spaces": loc.total_spaces,
        "classrooms_count": len(loc.classrooms) if loc.classrooms else (24 if loc.location_type == "BUILDING" else 0),
        "labs_count": 8 if loc.location_type == "BUILDING" else 0,
        "available_rooms_count": 6 if loc.location_type == "BUILDING" else 0
    } for loc in locations]

@app.get("/api/navigation/edges")
def api_get_edges(db: Session = Depends(get_db)):
    edges = get_edges(db)
    return [{
        "id": e.id,
        "source_id": e.source_id,
        "destination_id": e.destination_id,
        "distance": e.distance,
        "is_open": e.is_open,
        "crowd_factor": e.crowd_factor,
        "accessibility_penalty": e.accessibility_penalty,
        "delay_factor": e.delay_factor
    } for e in edges]

@app.get("/api/navigation/graph")
def api_get_graph(db: Session = Depends(get_db)):
    return build_graph(db)

from services.cost import explain_edge_cost
from models import Edge

@app.get("/api/navigation/edges/{edge_id}/cost")
def api_get_edge_cost(edge_id: int, db: Session = Depends(get_db)):
    edge = db.query(Edge).filter(Edge.id == edge_id).first()
    if not edge:
        raise HTTPException(status_code=404, detail="Edge not found")
    
    try:
        return explain_edge_cost(edge)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

from services.navigation import get_best_route
from typing import Optional
from models import Classroom

@app.get("/api/navigation/route")
def api_get_navigation_route(
    source_id: int, 
    destination_id: int, 
    source_room: Optional[str] = None, 
    destination_room: Optional[str] = None, 
    db: Session = Depends(get_db)
):
    try:
        return get_best_route(
            db, 
            source_id, 
            destination_id, 
            source_room=source_room, 
            destination_room=destination_room
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/navigation/rooms")
def api_get_navigation_rooms(db: Session = Depends(get_db)):
    classrooms = db.query(Classroom).order_by(Classroom.name).all()
    b_names = {
        1: "Building 1 — DESG Building",
        2: "Building 2 — CSE (AIDS)",
        3: "Building 3 — CSE (AI)",
        4: "Building 4 — CSE (AI&ML)"
    }
    return [{
        "id": c.id,
        "room": c.name,
        "building_number": c.building_number,
        "building_name": b_names.get(c.building_number, f"Building {c.building_number}"),
        "floor": c.floor,
        "floor_label": f"Floor {c.floor}",
        "class_number": c.name[-2:] if len(c.name) >= 2 else c.name,
        "class_label": f"Class {c.name[-2:]}" if len(c.name) >= 2 else f"Class {c.name}",
        "capacity": c.capacity,
        "location_id": c.location_id,
        "label": f"Room {c.name} — Floor {c.floor}, Class {c.name[-2:] if len(c.name) >= 2 else c.name}"
    } for c in classrooms]

from services.navigation import search_campus

@app.get("/api/navigation/search")
def api_navigation_search(q: str = "", db: Session = Depends(get_db)):
    return search_campus(db, q)

# Phase 9: Faculty Endpoints
from services.faculty import get_faculty_profile, update_faculty_status, search_faculty
from pydantic import BaseModel

class FacultyUpdate(BaseModel):
    status: str
    location_id: int

@app.get("/api/faculty/me")
def api_get_faculty_me(current_user: User = Depends(require_faculty), db: Session = Depends(get_db)):
    try:
        return get_faculty_profile(db, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.patch("/api/faculty/me")
def api_update_faculty_me(update_data: FacultyUpdate, current_user: User = Depends(require_faculty), db: Session = Depends(get_db)):
    try:
        return update_faculty_status(db, current_user.id, update_data.status, update_data.location_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/student/faculty-search")
def api_student_faculty_search(query: str = None, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    return search_faculty(db, query)

# Phase 10: Classroom Availability
from datetime import date, time, timedelta
from services.classroom_availability import get_classroom_availability

@app.get("/api/classrooms/availability")
def api_get_classroom_availability(target_date: date, target_time: time, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    try:
        return get_classroom_availability(db, target_date, target_time)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# Phase 11: Auditorium Availability & Management
from services.auditorium import get_schedule, get_schedule_range, add_booking, update_booking, delete_booking, mark_holiday
from models import AuditoriumStatusEnum
from typing import Optional

class AuditoriumBookingCreate(BaseModel):
    date: date
    start_time: time
    end_time: time
    note: Optional[str] = None
    status: AuditoriumStatusEnum
    event_name: Optional[str] = None
    data_source: str = "DEMO"

class AuditoriumBookingUpdate(BaseModel):
    date: date
    start_time: time
    end_time: time
    note: Optional[str] = None
    status: AuditoriumStatusEnum
    event_name: Optional[str] = None
    data_source: str = "DEMO"

@app.get("/api/auditorium/schedule")
def api_get_auditorium_schedule(
    target_date: Optional[date] = None, 
    days: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # All authenticated users can view schedule
    if start_date and end_date:
        return get_schedule_range(db, start_date, end_date)
    
    if target_date and days and days > 1:
        end = target_date + timedelta(days=days - 1)
        return get_schedule_range(db, target_date, end)
        
    if not target_date and days and days > 1:
        today_d = date.today()
        end = today_d + timedelta(days=days - 1)
        return get_schedule_range(db, today_d, end)
        
    d = target_date or date.today()
    return get_schedule(db, d)

@app.post("/api/auditorium/booking")
def api_create_booking(booking: AuditoriumBookingCreate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        slot = add_booking(
            db, booking.date, booking.start_time, booking.end_time, 
            booking.note, booking.status, booking.event_name, booking.data_source
        )
        return {"id": slot.id, "message": "Booking created successfully"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.patch("/api/auditorium/booking/{slot_id}")
def api_update_booking(slot_id: int, booking: AuditoriumBookingUpdate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        slot = update_booking(
            db, slot_id, booking.date, booking.start_time, booking.end_time, 
            booking.note, booking.status, booking.event_name, booking.data_source
        )
        return {"id": slot.id, "message": "Booking updated successfully"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/auditorium/booking/{slot_id}")
def api_delete_booking(slot_id: int, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        return delete_booking(db, slot_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/auditorium/holiday")
def api_mark_holiday(target_date: date, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        slot = mark_holiday(db, target_date)
        return {"id": slot.id, "message": "Holiday marked successfully"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# Phase 19: Manager Map Editor and User Roles
from services.manager import (
    create_location, update_location, delete_location,
    create_edge, update_edge, delete_edge,
    get_all_users, create_user, update_user_role, delete_user
)

class LocationCreate(BaseModel):
    name: str
    location_type: str
    x: float
    y: float
    building_number: Optional[int] = None
    capacity: Optional[int] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    status: Optional[str] = "AVAILABLE"
    available_spaces: Optional[int] = None
    total_spaces: Optional[int] = None

class EdgeCreate(BaseModel):
    source_id: int
    destination_id: int
    distance: float
    is_open: bool = True
    crowd_factor: float = 1.0
    accessibility_penalty: float = 0.0
    delay_factor: float = 0.0

class RoleUpdate(BaseModel):
    role: UserRole

class UserCreate(BaseModel):
    username: str
    password: str
    role: UserRole
    email: Optional[str] = None
    full_name: Optional[str] = None

@app.get("/api/manager/locations")
def api_manager_get_locations(current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    locations = get_locations(db)
    return [{
        "id": loc.id,
        "name": loc.name,
        "type": loc.location_type,
        "location_type": loc.location_type,
        "building_number": loc.building_number,
        "x": loc.x_coordinate,
        "y": loc.y_coordinate,
        "capacity": loc.capacity,
        "description": loc.description,
        "icon": loc.icon,
        "status": loc.status or "AVAILABLE",
        "available_spaces": loc.available_spaces,
        "total_spaces": loc.total_spaces
    } for loc in locations]

@app.post("/api/manager/locations")
def api_manager_create_location(data: LocationCreate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    loc = create_location(
        db, data.name, data.location_type, data.x, data.y,
        building_number=data.building_number,
        capacity=data.capacity,
        description=data.description,
        icon=data.icon,
        status=data.status,
        available_spaces=data.available_spaces,
        total_spaces=data.total_spaces
    )
    return {"id": loc.id, "message": "Location created"}

@app.patch("/api/manager/locations/{loc_id}")
def api_manager_update_location(loc_id: int, data: LocationCreate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        loc = update_location(
            db, loc_id, data.name, data.location_type, data.x, data.y,
            building_number=data.building_number,
            capacity=data.capacity,
            description=data.description,
            icon=data.icon,
            status=data.status,
            available_spaces=data.available_spaces,
            total_spaces=data.total_spaces
        )
        return {"id": loc.id, "message": "Location updated"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/manager/locations/{loc_id}")
def api_manager_delete_location(loc_id: int, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        return delete_location(db, loc_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/manager/edges")
def api_manager_get_edges(current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    edges = get_edges(db)
    return [{
        "id": e.id,
        "source_id": e.source_id,
        "destination_id": e.destination_id,
        "distance": e.distance,
        "is_open": e.is_open,
        "crowd_factor": e.crowd_factor,
        "accessibility_penalty": e.accessibility_penalty,
        "delay_factor": e.delay_factor
    } for e in edges]

@app.post("/api/manager/edges")
def api_manager_create_edge(data: EdgeCreate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        edge = create_edge(
            db, data.source_id, data.destination_id, data.distance, 
            data.is_open, data.crowd_factor, data.accessibility_penalty, data.delay_factor
        )
        return {"id": edge.id, "message": "Edge created"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.patch("/api/manager/edges/{edge_id}")
def api_manager_update_edge(edge_id: int, data: EdgeCreate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        edge = update_edge(
            db, edge_id, data.distance, 
            data.is_open, data.crowd_factor, data.accessibility_penalty, data.delay_factor
        )
        return {"id": edge.id, "message": "Edge updated"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/manager/edges/{edge_id}")
def api_manager_delete_edge(edge_id: int, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        return delete_edge(db, edge_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/manager/users")
def api_manager_get_users(current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    users = get_all_users(db)
    return [{
        "id": u.id,
        "username": u.username,
        "email": u.email,
        "role": u.role.value
    } for u in users]

@app.post("/api/manager/users", status_code=status.HTTP_201_CREATED)
def api_manager_create_user(data: UserCreate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        u = create_user(
            db,
            username=data.username,
            password=data.password,
            role=data.role,
            email=data.email,
            full_name=data.full_name,
        )
        return {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "role": u.role.value,
            "message": f"User '{u.username}' created with role {u.role.value}"
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.patch("/api/manager/users/{user_id}/role")
def api_manager_update_user_role(user_id: int, data: RoleUpdate, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        u = update_user_role(db, user_id, data.role, current_user.id)
        return {"id": u.id, "message": "Role updated successfully", "new_role": u.role.value}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/manager/users/{user_id}")
def api_manager_delete_user(user_id: int, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        return delete_user(db, user_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# Campus Events Module
from services.events import get_events, get_event_by_id, create_event, delete_event
from models import CampusEvent

@app.get("/api/events")
def api_get_events(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    events = get_events(db)
    return [{
        "id": ev.id,
        "title": ev.title,
        "description": ev.description,
        "event_date": ev.event_date.isoformat() if ev.event_date else None,
        "start_time": ev.start_time.strftime("%H:%M") if ev.start_time else None,
        "end_time": ev.end_time.strftime("%H:%M") if ev.end_time else None,
        "venue": ev.venue,
        "poster_url": ev.poster_url,
        "document_name": ev.document_name,
        "created_by": ev.creator.username if ev.creator else None,
        "created_at": ev.created_at.isoformat() if ev.created_at else None
    } for ev in events]

@app.post("/api/manager/events", status_code=status.HTTP_201_CREATED)
async def api_manager_create_event(
    title: str = Form(...),
    event_date: str = Form(...),
    start_time: str = Form(...),
    end_time: str = Form(...),
    description: Optional[str] = Form(None),
    venue: Optional[str] = Form("Main Campus"),
    file: Optional[UploadFile] = File(None),
    current_user: User = Depends(require_manager),
    db: Session = Depends(get_db)
):
    try:
        from datetime import datetime as dt, time as dt_time
        parsed_date = dt.strptime(event_date.strip(), "%Y-%m-%d").date()
        
        def parse_t(t_str):
            parts = [int(p) for p in t_str.strip().split(":")]
            return dt_time(hour=parts[0], minute=parts[1], second=parts[2] if len(parts) > 2 else 0)

        parsed_start = parse_t(start_time)
        parsed_end = parse_t(end_time)

        poster_url = None
        document_name = None

        if file and file.filename:
            document_name = file.filename
            clean_name = file.filename.replace(" ", "_")
            unique_filename = f"{uuid.uuid4().hex[:10]}_{clean_name}"
            save_path = os.path.join("uploads", "events", unique_filename)
            with open(save_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            poster_url = f"/uploads/events/{unique_filename}"

        ev = create_event(
            db,
            title=title,
            event_date=parsed_date,
            start_time=parsed_start,
            end_time=parsed_end,
            description=description,
            venue=venue,
            poster_url=poster_url,
            document_name=document_name,
            created_by_id=current_user.id
        )

        return {
            "id": ev.id,
            "title": ev.title,
            "description": ev.description,
            "event_date": ev.event_date.isoformat(),
            "start_time": ev.start_time.strftime("%H:%M"),
            "end_time": ev.end_time.strftime("%H:%M"),
            "venue": ev.venue,
            "poster_url": ev.poster_url,
            "document_name": ev.document_name,
            "created_by": current_user.username,
            "message": f"Event '{ev.title}' created successfully."
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/manager/events/{event_id}")
def api_manager_delete_event(event_id: int, current_user: User = Depends(require_manager), db: Session = Depends(get_db)):
    try:
        return delete_event(db, event_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# Master Academic Timetable & Faculty Discovery Endpoints
from datetime import datetime
from services.timetable import (
    calculate_end_time, get_academic_buildings, get_available_classrooms_for_slot,
    create_timetable_entry, delete_timetable_entry, get_faculty_academic_profile,
    get_faculty_schedule
)

class TimetableCreate(BaseModel):
    date: date
    start_time: time
    teaching_type: str # LESSON, LAB, TUT
    building_number: int # 1, 2, 3, 4
    classroom_id: int
    course_name: str

@app.get("/api/faculty")
def api_get_all_faculty(
    query: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return search_faculty(db, query)

@app.get("/api/faculty/{faculty_id}")
def api_get_faculty_detail(
    faculty_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return get_faculty_academic_profile(db, faculty_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.get("/api/faculty/{faculty_id}/schedule")
def api_get_faculty_schedule_endpoint(
    faculty_id: int,
    target_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return get_faculty_schedule(db, faculty_id, target_date)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.get("/api/faculty/{faculty_id}/today")
def api_get_faculty_today_schedule(
    faculty_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return get_faculty_schedule(db, faculty_id, datetime.now().date())
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.get("/api/faculty/{faculty_id}/current-class")
def api_get_faculty_current_class(
    faculty_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        prof = get_faculty_academic_profile(db, faculty_id)
        return {"current_class": prof["current_class"], "academic_status": prof["academic_status"]}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.get("/api/faculty/{faculty_id}/upcoming-class")
def api_get_faculty_upcoming_class(
    faculty_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        prof = get_faculty_academic_profile(db, faculty_id)
        return {"upcoming_class": prof["upcoming_class"], "academic_status": prof["academic_status"]}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.get("/api/available-buildings")
def api_get_available_buildings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_academic_buildings(db)

@app.get("/api/available-classrooms")
def api_get_available_classrooms(
    target_date: date,
    start_time: time,
    building_number: int,
    teaching_type: Optional[str] = "LESSON",
    duration_hours: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        if duration_hours:
            end_time = time(start_time.hour + duration_hours, start_time.minute)
        else:
            end_time = calculate_end_time(start_time, teaching_type)
        return get_available_classrooms_for_slot(db, target_date, start_time, end_time, building_number)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/timetable")
def api_create_timetable(
    data: TimetableCreate,
    current_user: User = Depends(require_faculty),
    db: Session = Depends(get_db)
):
    faculty = db.query(models.Faculty).filter(models.Faculty.user_id == current_user.id).first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty profile not found for user")
    
    try:
        return create_timetable_entry(
            db=db,
            faculty_id=faculty.id,
            target_date=data.date,
            start_time=data.start_time,
            teaching_type=data.teaching_type,
            building_number=data.building_number,
            classroom_id=data.classroom_id,
            course_name=data.course_name
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.delete("/api/timetable/{slot_id}")
def api_delete_timetable(
    slot_id: int,
    current_user: User = Depends(require_faculty),
    db: Session = Depends(get_db)
):
    faculty = db.query(models.Faculty).filter(models.Faculty.user_id == current_user.id).first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty profile not found for user")
    
    try:
        return delete_timetable_entry(db=db, slot_id=slot_id, faculty_id=faculty.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

