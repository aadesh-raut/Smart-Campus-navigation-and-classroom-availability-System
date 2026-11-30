from sqlalchemy.orm import Session
from datetime import date, time, datetime
from sqlalchemy import or_, and_
from models import Classroom, TimetableSlot, DayOfWeek

def get_classroom_availability(db: Session, target_date: date, target_time: time):
    # Validate operating window 08:00 - 18:00
    if target_time < time(8, 0) or target_time > time(18, 0):
        raise ValueError("Requested time is outside the operating window (08:00 - 18:00)")

    # Python weekday() returns 0 for Monday, 6 for Sunday. This matches our DayOfWeek enum.
    day_of_week = DayOfWeek(target_date.weekday())

    # Get all classrooms
    classrooms = db.query(Classroom).all()
    
    # Get overlapping timetable slots for this day and time (date-specific or day_of_week recurring)
    overlapping_slots = db.query(TimetableSlot).filter(
        or_(
            TimetableSlot.date == target_date,
            and_(TimetableSlot.date.is_(None), TimetableSlot.day_of_week == day_of_week)
        ),
        TimetableSlot.start_time <= target_time,
        TimetableSlot.end_time > target_time # > because if class ends exactly at target_time, it's not occupied at that exact moment for the next class
    ).all()
    
    occupied_classroom_ids = {slot.classroom_id: slot for slot in overlapping_slots}
    
    results = []
    for room in classrooms:
        if room.id in occupied_classroom_ids:
            slot = occupied_classroom_ids[room.id]
            faculty_name = slot.faculty.name if slot.faculty else "Unknown"
            results.append({
                "id": room.id,
                "room": room.name,
                "status": "OCCUPIED",
                "course_name": slot.course_name,
                "faculty_name": faculty_name,
                "start_time": slot.start_time.strftime("%H:%M"),
                "end_time": slot.end_time.strftime("%H:%M"),
                "location_id": room.location_id,
                "capacity": room.capacity or 60,
                "building_number": room.building_number,
                "data_source": room.data_source
            })
        else:
            results.append({
                "id": room.id,
                "room": room.name,
                "status": "FREE",
                "course_name": None,
                "faculty_name": None,
                "start_time": None,
                "end_time": None,
                "location_id": room.location_id,
                "capacity": room.capacity or 60,
                "building_number": room.building_number,
                "data_source": room.data_source
            })
            
    return results
