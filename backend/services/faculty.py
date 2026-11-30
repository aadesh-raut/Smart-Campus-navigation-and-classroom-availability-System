from sqlalchemy.orm import Session
from models import Faculty, FacultyStatus, FacultyStatusEnum, Location, User, Department
from services.timetable import get_faculty_academic_profile

def get_faculty_profile(db: Session, user_id: int):
    faculty = db.query(Faculty).filter(Faculty.user_id == user_id).first()
    if not faculty:
        raise ValueError("Faculty profile not found for this user")
    
    academic = get_faculty_academic_profile(db, faculty.id)
    status_record = db.query(FacultyStatus).filter(FacultyStatus.faculty_id == faculty.id).order_by(FacultyStatus.updated_at.desc()).first()
    
    status_val = status_record.status.value if status_record else academic["status"]
    location_id = academic["location_id"] or (status_record.location_id if status_record else None)
    location_name = academic["building"] or (status_record.location.name if status_record and status_record.location else None)

    return {
        "id": faculty.id,
        "name": faculty.name,
        "email": faculty.email or (faculty.user.email if faculty.user else None),
        "department": faculty.department.name,
        "status": status_val,
        "academic_status": academic["academic_status"],
        "expected_location": academic["expected_location"],
        "current_class": academic["current_class"],
        "upcoming_class": academic["upcoming_class"],
        "location_id": location_id,
        "location_name": location_name,
        "room": academic["room"],
        "building": academic["building"]
    }

def update_faculty_status(db: Session, user_id: int, status: str, location_id: int):
    faculty = db.query(Faculty).filter(Faculty.user_id == user_id).first()
    if not faculty:
        raise ValueError("Faculty profile not found")
        
    try:
        status_enum = FacultyStatusEnum(status)
    except ValueError:
        raise ValueError(f"Invalid status: {status}")
        
    if location_id is not None:
        location = db.query(Location).filter(Location.id == location_id).first()
        if not location:
            raise ValueError(f"Invalid location ID: {location_id}")
            
    # Check if a status record already exists for this faculty
    status_record = db.query(FacultyStatus).filter(FacultyStatus.faculty_id == faculty.id).first()
    if not status_record:
        status_record = FacultyStatus(faculty_id=faculty.id, status=status_enum, location_id=location_id)
        db.add(status_record)
    else:
        status_record.status = status_enum
        status_record.location_id = location_id
        
    db.commit()
    return get_faculty_profile(db, user_id)

def search_faculty(db: Session, query: str = None):
    faculties = db.query(Faculty).all()
    results = []
    
    for faculty in faculties:
        if query and (query.lower() not in faculty.name.lower() and query.lower() not in faculty.department.name.lower()):
            continue
            
        academic = get_faculty_academic_profile(db, faculty.id)
        status_record = db.query(FacultyStatus).filter(FacultyStatus.faculty_id == faculty.id).first()
        
        status_val = academic["status"]
        if academic["academic_status"] == "IN PROGRESS":
            status_val = FacultyStatusEnum.IN_CLASS.value
        elif status_record:
            status_val = status_record.status.value

        location_id = academic["location_id"] or (status_record.location_id if status_record else None)
        location_name = academic["building"] or (status_record.location.name if status_record and status_record.location else None)

        results.append({
            "id": faculty.id,
            "name": faculty.name,
            "email": faculty.email or (faculty.user.email if faculty.user else None),
            "department": faculty.department.name,
            "status": status_val,
            "academic_status": academic["academic_status"],
            "expected_location": academic["expected_location"],
            "current_class": academic["current_class"],
            "upcoming_class": academic["upcoming_class"],
            "location_id": location_id,
            "location_name": location_name,
            "room": academic["room"],
            "building": academic["building"]
        })
        
    return results
