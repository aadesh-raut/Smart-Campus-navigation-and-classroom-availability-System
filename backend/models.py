import enum
from sqlalchemy import Column, Integer, String, Text, Float, Boolean, ForeignKey, Enum, DateTime, Date, Time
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

    # Academic group registration for students / users
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True)
    division_id = Column(Integer, ForeignKey("divisions.id"), nullable=True)
    year = Column(String, nullable=True) # 'FY', 'SY', 'TY', 'Last Year'

    faculty_profile = relationship("Faculty", back_populates="user", uselist=False)
    department = relationship("Department", foreign_keys=[department_id])
    branch = relationship("Branch", foreign_keys=[branch_id])
    division = relationship("Division", foreign_keys=[division_id])
    notifications_read = relationship("NotificationReadStatus", back_populates="user", cascade="all, delete-orphan")

class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    code = Column(String, nullable=True)

    branches = relationship("Branch", back_populates="department", cascade="all, delete-orphan")
    faculties = relationship("Faculty", back_populates="department")

class Branch(Base):
    __tablename__ = "branches"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    code = Column(String, nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="CASCADE"), nullable=False)

    department = relationship("Department", back_populates="branches")
    divisions = relationship("Division", back_populates="branch", cascade="all, delete-orphan")
    faculty_assignments = relationship("FacultyAssignment", back_populates="branch", cascade="all, delete-orphan")

class Division(Base):
    __tablename__ = "divisions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False) # e.g., "A", "B", "C"
    branch_id = Column(Integer, ForeignKey("branches.id", ondelete="CASCADE"), nullable=False)

    branch = relationship("Branch", back_populates="divisions")
    faculty_assignments = relationship("FacultyAssignment", back_populates="division", cascade="all, delete-orphan")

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
    assignments = relationship("FacultyAssignment", back_populates="faculty", cascade="all, delete-orphan")

class FacultyAssignment(Base):
    __tablename__ = "faculty_assignments"

    id = Column(Integer, primary_key=True, index=True)
    faculty_id = Column(Integer, ForeignKey("faculties.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="CASCADE"), nullable=False)
    branch_id = Column(Integer, ForeignKey("branches.id", ondelete="CASCADE"), nullable=False)
    division_id = Column(Integer, ForeignKey("divisions.id", ondelete="CASCADE"), nullable=False)
    year = Column(String, nullable=True) # 'FY', 'SY', 'TY', 'Last Year' or None for all years
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    faculty = relationship("Faculty", back_populates="assignments")
    department = relationship("Department")
    branch = relationship("Branch", back_populates="faculty_assignments")
    division = relationship("Division", back_populates="faculty_assignments")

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

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    author_role = Column(Enum(UserRole), nullable=True)
    priority = Column(String, default="NORMAL") # 'LOW', 'NORMAL', 'HIGH', 'URGENT'
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=True)
    attachment_url = Column(String, nullable=True)
    attachment_name = Column(String, nullable=True)
    attachment_type = Column(String, nullable=True) # 'pdf', 'image', 'document'

    author = relationship("User")
    targets = relationship("NotificationTarget", back_populates="notification", cascade="all, delete-orphan")
    read_statuses = relationship("NotificationReadStatus", back_populates="notification", cascade="all, delete-orphan")

class NotificationTarget(Base):
    __tablename__ = "notification_targets"

    id = Column(Integer, primary_key=True, index=True)
    notification_id = Column(Integer, ForeignKey("notifications.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="CASCADE"), nullable=True)
    branch_id = Column(Integer, ForeignKey("branches.id", ondelete="CASCADE"), nullable=True)
    division_id = Column(Integer, ForeignKey("divisions.id", ondelete="CASCADE"), nullable=True)
    year = Column(String, nullable=True) # 'FY', 'SY', 'TY', 'Last Year' or None for all years
    target_type = Column(String, default="DIVISION") # 'ALL', 'DEPARTMENT', 'BRANCH', 'DIVISION'

    notification = relationship("Notification", back_populates="targets")
    department = relationship("Department")
    branch = relationship("Branch")
    division = relationship("Division")

class NotificationReadStatus(Base):
    __tablename__ = "notification_read_statuses"

    id = Column(Integer, primary_key=True, index=True)
    notification_id = Column(Integer, ForeignKey("notifications.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    read_at = Column(DateTime(timezone=True), server_default=func.now())

    notification = relationship("Notification", back_populates="read_statuses")
    user = relationship("User", back_populates="notifications_read")


