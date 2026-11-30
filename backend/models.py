import enum
from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, Enum, DateTime, Date, Time
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class TeachingType(enum.Enum):
    LESSON = "LESSON"
    LAB = "LAB"
    TUT = "TUT"

class UserRole(enum.Enum):
    STUDENT = "STUDENT"
    FACULTY = "FACULTY"
    MANAGER = "MANAGER"

class FacultyStatusEnum(enum.Enum):
    FREE = "FREE"
    BUSY = "BUSY"
    IN_CLASS = "IN_CLASS"

class AuditoriumStatusEnum(enum.Enum):
    FREE = "FREE"
    BOOKED = "BOOKED"
    UNAVAILABLE = "UNAVAILABLE"
    HOLIDAY = "HOLIDAY"

class DayOfWeek(enum.Enum):
    MONDAY = 0
    TUESDAY = 1
    WEDNESDAY = 2
    THURSDAY = 3
    FRIDAY = 4
    SATURDAY = 5
    SUNDAY = 6

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=True)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False)

    faculty_profile = relationship("Faculty", back_populates="user", uselist=False)

class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)

    faculties = relationship("Faculty", back_populates="department")

class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    location_type = Column(String, nullable=False) # e.g., BUILDING, AUDITORIUM, SEMINAR_HALL, GARDEN, PLAYGROUND, PARKING, LIBRARY, GATE, CAFETERIA, LAB, OTHER
    building_number = Column(Integer, nullable=True) # 1: DESH, 2: CSE (AIDS), 3: CSE (AI), 4: CSE-AIML
    x_coordinate = Column(Float, default=0.0)
    y_coordinate = Column(Float, default=0.0)
    capacity = Column(Integer, nullable=True)
    description = Column(String, nullable=True)
    icon = Column(String, nullable=True)
    status = Column(String, default="AVAILABLE")
    available_spaces = Column(Integer, nullable=True) # for parking
    total_spaces = Column(Integer, nullable=True)     # for parking

    classrooms = relationship("Classroom", back_populates="location")

class Faculty(Base):
    __tablename__ = "faculties"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    email = Column(String, nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    data_source = Column(String, default="DEMO")

    user = relationship("User", back_populates="faculty_profile")
    department = relationship("Department", back_populates="faculties")
    status_records = relationship("FacultyStatus", back_populates="faculty")
    timetable_slots = relationship("TimetableSlot", back_populates="faculty")

class FacultyStatus(Base):
    __tablename__ = "faculty_statuses"

    id = Column(Integer, primary_key=True, index=True)
    faculty_id = Column(Integer, ForeignKey("faculties.id"), nullable=False)
    status = Column(Enum(FacultyStatusEnum), nullable=False, default=FacultyStatusEnum.FREE)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    faculty = relationship("Faculty", back_populates="status_records")
    location = relationship("Location")

class Edge(Base):
    __tablename__ = "edges"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("locations.id"), nullable=False)
    destination_id = Column(Integer, ForeignKey("locations.id"), nullable=False)
    distance = Column(Float, nullable=False)
    is_open = Column(Boolean, default=True, nullable=False)
    crowd_factor = Column(Float, default=1.0)
    accessibility_penalty = Column(Float, default=0.0)
    delay_factor = Column(Float, default=0.0)

    source = relationship("Location", foreign_keys=[source_id])
    destination = relationship("Location", foreign_keys=[destination_id])

class Classroom(Base):
    __tablename__ = "classrooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True)
    building_number = Column(Integer, nullable=True) # 1, 2, 3, 4
    floor = Column(Integer, nullable=True)
    capacity = Column(Integer, nullable=True, default=60)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=False)
    data_source = Column(String, default="DEMO")

    location = relationship("Location", back_populates="classrooms")
    timetable_slots = relationship("TimetableSlot", back_populates="classroom")

class TimetableSlot(Base):
    __tablename__ = "timetable_slots"

    id = Column(Integer, primary_key=True, index=True)
    classroom_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    date = Column(Date, nullable=True) # Specific date of the class session
    day_of_week = Column(Enum(DayOfWeek), nullable=True)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    teaching_type = Column(Enum(TeachingType), nullable=False, default=TeachingType.LESSON)
    course_name = Column(String, nullable=False)
    faculty_id = Column(Integer, ForeignKey("faculties.id"), nullable=True)
    data_source = Column(String, default="DEMO")

    classroom = relationship("Classroom", back_populates="timetable_slots")
    faculty = relationship("Faculty", back_populates="timetable_slots")

class AuditoriumSlot(Base):
    __tablename__ = "auditorium_slots"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    status = Column(Enum(AuditoriumStatusEnum), nullable=False, default=AuditoriumStatusEnum.FREE)
    event_name = Column(String, nullable=True)
    data_source = Column(String, default="DEMO")
    note = Column(String, nullable=True)

class CampusEvent(Base):
    __tablename__ = "campus_events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    event_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    venue = Column(String, nullable=True)
    poster_url = Column(String, nullable=True)
    document_name = Column(String, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    creator = relationship("User")

