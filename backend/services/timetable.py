from datetime import date, time, datetime, timedelta
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from models import (
    Faculty, Classroom, Location, TimetableSlot, DayOfWeek, 
    TeachingType, Department, FacultyStatus, FacultyStatusEnum
)

TEACHING_DURATIONS = {
    "LESSON": 1,
    "LAB": 2,
    "TUT": 2
}

def calculate_end_time(start_time: time, teaching_type: str) -> time:
    tt_upper = teaching_type.upper()
    if tt_upper not in TEACHING_DURATIONS:
        raise ValueError(f"Invalid teaching type '{teaching_type}'. Allowed: LESSON, LAB, TUT")
    
    duration_hours = TEACHING_DURATIONS[tt_upper]
    new_hour = start_time.hour + duration_hours
    if new_hour > 23:
        raise ValueError("Class session cannot exceed midnight")
    return time(new_hour, start_time.minute, start_time.second)

def get_academic_buildings(db: Session) -> List[Dict[str, Any]]:
    # Buildings: 1: DESH, 2: CSE (DS), 3: CSE (AI), 4: CSE-AIML
    # Retrieve locations with building_number 1 to 4
    buildings = db.query(Location).filter(Location.building_number.isnot(None)).order_by(Location.building_number.asc()).all()
    
    result = []
    for b in buildings:
        result.append({
            "building_number": b.building_number,
            "name": b.name,
            "location_id": b.id,
            "type": b.location_type
        })
    return result

def get_available_classrooms_for_slot(
    db: Session, 
    target_date: date, 
    start_time: time, 
    end_time: time, 
    building_number: int
) -> Dict[str, Any]:
    # Query classrooms belonging to building_number
    rooms = db.query(Classroom).filter(Classroom.building_number == building_number).order_by(Classroom.name.asc()).all()
    if not rooms:
        # Fallback to check location if building_number not set on classroom
        building_loc = db.query(Location).filter(Location.building_number == building_number).first()
        if building_loc:
            rooms = db.query(Classroom).filter(Classroom.location_id == building_loc.id).order_by(Classroom.name.asc()).all()
    
    day_enum = DayOfWeek(target_date.weekday())
    
    # Query overlapping slots on target_date OR (day_of_week match where date is None)
    overlapping_slots = db.query(TimetableSlot).filter(
        or_(
            TimetableSlot.date == target_date,
            and_(TimetableSlot.date.is_(None), TimetableSlot.day_of_week == day_enum)
        ),
        # Overlap condition: max(start1, start2) < min(end1, end2)
        TimetableSlot.start_time < end_time,
        TimetableSlot.end_time > start_time
    ).all()

    occupied_map = {slot.classroom_id: slot for slot in overlapping_slots}

    available_rooms = []
    occupied_rooms = []

    for room in rooms:
        if room.id in occupied_map:
            slot = occupied_map[room.id]
            fac_name = slot.faculty.name if slot.faculty else "Faculty Assigned"
            occupied_rooms.append({
                "id": room.id,
                "name": room.name,
                "capacity": room.capacity or 60,
                "floor": room.floor or 1,
                "building_number": room.building_number or building_number,
                "location_id": room.location_id,
                "occupied_by": fac_name,
                "course_name": slot.course_name,
                "time_range": f"{slot.start_time.strftime('%H:%M')}–{slot.end_time.strftime('%H:%M')}"
            })
        else:
            available_rooms.append({
                "id": room.id,
                "name": room.name,
                "capacity": room.capacity or 60,
                "floor": room.floor or 1,
                "building_number": room.building_number or building_number,
                "location_id": room.location_id
            })

    # Sort available rooms by capacity descending for smart recommendation
    recommended_room = None
    if available_rooms:
        # Recommend the best room (e.g. balanced capacity)
        sorted_by_cap = sorted(available_rooms, key=lambda r: r["capacity"], reverse=True)
        recommended_room = sorted_by_cap[0]

    return {
        "building_number": building_number,
        "date": target_date.isoformat(),
        "start_time": start_time.strftime("%H:%M"),
        "end_time": end_time.strftime("%H:%M"),
        "available_count": len(available_rooms),
        "occupied_count": len(occupied_rooms),
        "available_rooms": available_rooms,
        "occupied_rooms": occupied_rooms,
        "recommended_room": recommended_room
    }

def create_timetable_entry(
    db: Session,
    faculty_id: int,
    target_date: date,
    start_time: time,
    teaching_type: str,
    building_number: int,
    classroom_id: int,
    course_name: str
) -> Dict[str, Any]:
    # Validate teaching type & duration
    tt_upper = teaching_type.upper()
    if tt_upper not in TEACHING_DURATIONS:
        raise ValueError("Teaching type must be LESSON, LAB, or TUT")
    
    end_time = calculate_end_time(start_time, tt_upper)
    
    # Validate operating hours (08:00 to 18:00)
    if start_time < time(8, 0) or end_time > time(18, 0):
        raise ValueError("Class hours must be within operating window (08:00 - 18:00)")

    # Validate classroom
    classroom = db.query(Classroom).filter(Classroom.id == classroom_id).first()
    if not classroom:
        raise ValueError(f"Classroom with ID {classroom_id} not found")

    if classroom.building_number and classroom.building_number != building_number:
        raise ValueError(f"Classroom {classroom.name} does not belong to Building {building_number}")

    # Validate faculty
    faculty = db.query(Faculty).filter(Faculty.id == faculty_id).first()
    if not faculty:
        raise ValueError(f"Faculty with ID {faculty_id} not found")

    day_enum = DayOfWeek(target_date.weekday())

    # 1. Faculty Conflict Check:
    # A faculty member cannot have overlapping classes
    faculty_conflict = db.query(TimetableSlot).filter(
        TimetableSlot.faculty_id == faculty_id,
        or_(
            TimetableSlot.date == target_date,
            and_(TimetableSlot.date.is_(None), TimetableSlot.day_of_week == day_enum)
        ),
        TimetableSlot.start_time < end_time,
        TimetableSlot.end_time > start_time
    ).first()

    if faculty_conflict:
        start_fmt = faculty_conflict.start_time.strftime("%I:%M %p").lstrip("0")
        end_fmt = faculty_conflict.end_time.strftime("%I:%M %p").lstrip("0")
        raise ValueError(f"You already have a class scheduled during this time ({start_fmt} to {end_fmt}).")

    # 2. Classroom Conflict Check:
    # Two faculty members cannot occupy the same classroom during overlapping periods
    room_conflict = db.query(TimetableSlot).filter(
        TimetableSlot.classroom_id == classroom_id,
        or_(
            TimetableSlot.date == target_date,
            and_(TimetableSlot.date.is_(None), TimetableSlot.day_of_week == day_enum)
        ),
        TimetableSlot.start_time < end_time,
        TimetableSlot.end_time > start_time
    ).first()

    if room_conflict:
        start_fmt = room_conflict.start_time.strftime("%I:%M %p").lstrip("0")
        end_fmt = room_conflict.end_time.strftime("%I:%M %p").lstrip("0")
        raise ValueError(f"Room {classroom.name} is occupied and already booked during this time ({start_fmt}–{end_fmt}).")

    # Create slot
    slot = TimetableSlot(
        classroom_id=classroom.id,
        faculty_id=faculty.id,
        date=target_date,
        day_of_week=day_enum,
        start_time=start_time,
        end_time=end_time,
        teaching_type=TeachingType[tt_upper],
        course_name=course_name.strip(),
        data_source="DEMO"
    )
    db.add(slot)
    db.commit()
    db.refresh(slot)

    return {
        "id": slot.id,
        "faculty_id": slot.faculty_id,
        "faculty_name": faculty.name,
        "classroom_id": slot.classroom_id,
        "classroom_name": classroom.name,
        "building_number": classroom.building_number or building_number,
        "building_name": classroom.location.name if classroom.location else f"Building {building_number}",
        "date": slot.date.isoformat(),
        "start_time": slot.start_time.strftime("%H:%M"),
        "end_time": slot.end_time.strftime("%H:%M"),
        "teaching_type": slot.teaching_type.value,
        "course_name": slot.course_name,
        "message": "Timetable entry created successfully"
    }

def delete_timetable_entry(db: Session, slot_id: int, faculty_id: int) -> Dict[str, Any]:
    slot = db.query(TimetableSlot).filter(TimetableSlot.id == slot_id).first()
    if not slot:
        raise ValueError(f"Timetable entry with ID {slot_id} not found")
    
    if slot.faculty_id != faculty_id:
        raise ValueError("You are not authorized to delete another faculty's timetable entry")

    db.delete(slot)
    db.commit()
    return {"message": "Timetable entry deleted successfully", "id": slot_id}

def get_faculty_academic_profile(
    db: Session, 
    faculty_id: int, 
    query_date: Optional[date] = None, 
    query_time: Optional[time] = None
) -> Dict[str, Any]:
    faculty = db.query(Faculty).filter(Faculty.id == faculty_id).first()
    if not faculty:
        raise ValueError(f"Faculty with ID {faculty_id} not found")

    now = datetime.now()
    target_date = query_date or now.date()
    target_time = query_time or now.time()
    day_enum = DayOfWeek(target_date.weekday())

    # Fetch all timetable slots for this faculty today
    slots = db.query(TimetableSlot).filter(
        TimetableSlot.faculty_id == faculty.id,
        or_(
            TimetableSlot.date == target_date,
            and_(TimetableSlot.date.is_(None), TimetableSlot.day_of_week == day_enum)
        )
    ).order_by(TimetableSlot.start_time.asc()).all()

    current_slot = None
    upcoming_slot = None
    completed_slots = []

    for s in slots:
        if s.start_time <= target_time < s.end_time:
            current_slot = s
        elif s.start_time > target_time:
            if upcoming_slot is None:
                upcoming_slot = s
        elif s.end_time <= target_time:
            completed_slots.append(s)

    # Calculate status and expected location
    # Possible states: UPCOMING, IN PROGRESS, COMPLETED, NO CLASS
    if current_slot:
        academic_status = "IN PROGRESS"
        legacy_status = "IN_CLASS"
        loc_name = current_slot.classroom.location.name if current_slot.classroom.location else "Campus"
        expected_location = f"{loc_name}, Room {current_slot.classroom.name}"
        location_id = current_slot.classroom.location_id
        room_name = current_slot.classroom.name
        building_name = loc_name
        active_class = {
            "id": current_slot.id,
            "subject": current_slot.course_name,
            "teaching_type": current_slot.teaching_type.value,
            "start_time": current_slot.start_time.strftime("%I:%M %p").lstrip("0"),
            "end_time": current_slot.end_time.strftime("%I:%M %p").lstrip("0"),
            "building": loc_name,
            "room": current_slot.classroom.name,
            "location_id": current_slot.classroom.location_id,
            "date": (current_slot.date or target_date).isoformat()
        }
    elif upcoming_slot:
        academic_status = "UPCOMING"
        legacy_status = "FREE"
        loc_name = upcoming_slot.classroom.location.name if upcoming_slot.classroom.location else "Campus"
        expected_location = f"Expected in {loc_name}, Room {upcoming_slot.classroom.name} at {upcoming_slot.start_time.strftime('%I:%M %p').lstrip('0')}"
        location_id = upcoming_slot.classroom.location_id
        room_name = upcoming_slot.classroom.name
        building_name = loc_name
        active_class = None
    elif completed_slots:
        academic_status = "COMPLETED"
        legacy_status = "FREE"
        expected_location = f"{faculty.department.name} Department Cabin"
        location_id = None
        room_name = None
        building_name = faculty.department.name
        active_class = None
    else:
        academic_status = "NO CLASS"
        legacy_status = "FREE"
        expected_location = f"{faculty.department.name} Department Cabin"
        location_id = None
        room_name = None
        building_name = faculty.department.name
        active_class = None

    next_class_info = None
    if upcoming_slot:
        next_loc_name = upcoming_slot.classroom.location.name if upcoming_slot.classroom.location else "Campus"
        next_class_info = {
            "id": upcoming_slot.id,
            "subject": upcoming_slot.course_name,
            "teaching_type": upcoming_slot.teaching_type.value,
            "start_time": upcoming_slot.start_time.strftime("%I:%M %p").lstrip("0"),
            "end_time": upcoming_slot.end_time.strftime("%I:%M %p").lstrip("0"),
            "building": next_loc_name,
            "room": upcoming_slot.classroom.name,
            "location_id": upcoming_slot.classroom.location_id,
            "date": (upcoming_slot.date or target_date).isoformat()
        }

    return {
        "id": faculty.id,
        "name": faculty.name,
        "email": faculty.email or (faculty.user.email if faculty.user else None),
        "department": faculty.department.name,
        "academic_status": academic_status,
        "status": legacy_status, # for backward compatibility with existing badges
        "expected_location": expected_location,
        "location_id": location_id,
        "room": room_name,
        "building": building_name,
        "current_class": active_class,
        "upcoming_class": next_class_info,
        "total_classes_today": len(slots),
        "data_source": faculty.data_source
    }

def get_faculty_schedule(db: Session, faculty_id: int, target_date: Optional[date] = None) -> List[Dict[str, Any]]:
    faculty = db.query(Faculty).filter(Faculty.id == faculty_id).first()
    if not faculty:
        raise ValueError(f"Faculty with ID {faculty_id} not found")

    query = db.query(TimetableSlot).filter(TimetableSlot.faculty_id == faculty_id)
    if target_date:
        day_enum = DayOfWeek(target_date.weekday())
        query = query.filter(
            or_(
                TimetableSlot.date == target_date,
                and_(TimetableSlot.date.is_(None), TimetableSlot.day_of_week == day_enum)
            )
        )
    
    slots = query.order_by(TimetableSlot.date.asc(), TimetableSlot.start_time.asc()).all()

    return [{
        "id": s.id,
        "course_name": s.course_name,
        "teaching_type": s.teaching_type.value,
        "date": s.date.isoformat() if s.date else None,
        "day_of_week": s.day_of_week.name if s.day_of_week else (s.date.strftime("%A").upper() if s.date else None),
        "day_name": s.day_of_week.name.capitalize() if s.day_of_week else (s.date.strftime("%A") if s.date else "Monday"),
        "start_time": s.start_time.strftime("%H:%M"),
        "end_time": s.end_time.strftime("%H:%M"),
        "start_time_formatted": s.start_time.strftime("%I:%M %p").lstrip("0"),
        "end_time_formatted": s.end_time.strftime("%I:%M %p").lstrip("0"),
        "classroom_id": s.classroom_id,
        "room": s.classroom.name,
        "building_number": s.classroom.building_number,
        "building_name": s.classroom.location.name if s.classroom.location else f"Building {s.classroom.building_number}",
        "location_id": s.classroom.location_id,
        "faculty_name": faculty.name,
        "faculty_email": faculty.email or (faculty.user.email if faculty.user else None)
    } for s in slots]
