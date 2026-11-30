from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import func
from models import Location, Edge, User, UserRole, Faculty, FacultyStatus, FacultyStatusEnum, Department, Branch, Division
from services.academic_structure import normalize_academic_year
from auth import get_password_hash
from typing import List, Optional

def create_location(db: Session, name: str, location_type: str, x: float, y: float, 
                    building_number: Optional[int] = None, capacity: Optional[int] = None, 
                    description: Optional[str] = None, icon: Optional[str] = None, 
                    status: Optional[str] = "AVAILABLE", available_spaces: Optional[int] = None, 
                    total_spaces: Optional[int] = None) -> Location:
    loc = Location(
        name=name,
        location_type=location_type,
        x_coordinate=x,
        y_coordinate=y,
        building_number=building_number,
        capacity=capacity,
        description=description,
        icon=icon,
        status=status or "AVAILABLE",
        available_spaces=available_spaces,
        total_spaces=total_spaces
    )
    db.add(loc)
    db.commit()
    db.refresh(loc)
    return loc

def update_location(db: Session, location_id: int, name: str, location_type: str, x: float, y: float,
                    building_number: Optional[int] = None, capacity: Optional[int] = None, 
                    description: Optional[str] = None, icon: Optional[str] = None, 
                    status: Optional[str] = None, available_spaces: Optional[int] = None, 
                    total_spaces: Optional[int] = None) -> Location:
    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise ValueError(f"Location {location_id} not found.")
    
    loc.name = name
    loc.location_type = location_type
    loc.x_coordinate = x
    loc.y_coordinate = y
    if building_number is not None:
        loc.building_number = building_number
    if capacity is not None:
        loc.capacity = capacity
    if description is not None:
        loc.description = description
    if icon is not None:
        loc.icon = icon
    if status is not None:
        loc.status = status
    if available_spaces is not None:
        loc.available_spaces = available_spaces
    if total_spaces is not None:
        loc.total_spaces = total_spaces
    
    db.commit()
    db.refresh(loc)
    return loc

def delete_location(db: Session, location_id: int) -> dict:
    loc = db.query(Location).filter(Location.id == location_id).first()
    if not loc:
        raise ValueError(f"Location {location_id} not found.")
    
    # Safely check if edges exist
    edges = db.query(Edge).filter(
        (Edge.source_id == location_id) | (Edge.destination_id == location_id)
    ).count()
    
    if edges > 0:
        raise ValueError(f"Cannot delete location {location_id}. It is connected to {edges} edges. Delete the edges first.")
        
    db.delete(loc)
    db.commit()
    return {"message": "Location deleted successfully"}

def create_edge(db: Session, source_id: int, destination_id: int, distance: float, 
                is_open: bool, crowd_factor: float, accessibility_penalty: float, delay_factor: float) -> Edge:
    if source_id == destination_id:
        raise ValueError("Source and destination cannot be the same.")
    
    # Check if exists
    existing = db.query(Edge).filter(
        (Edge.source_id == source_id) & (Edge.destination_id == destination_id)
    ).first()
    if existing:
        raise ValueError("Edge already exists between these locations.")
        
    edge = Edge(
        source_id=source_id,
        destination_id=destination_id,
        distance=distance,
        is_open=is_open,
        crowd_factor=crowd_factor,
        accessibility_penalty=accessibility_penalty,
        delay_factor=delay_factor
    )
    db.add(edge)
    db.commit()
    db.refresh(edge)
    return edge

def update_edge(db: Session, edge_id: int, distance: float, 
                is_open: bool, crowd_factor: float, accessibility_penalty: float, delay_factor: float) -> Edge:
    edge = db.query(Edge).filter(Edge.id == edge_id).first()
    if not edge:
        raise ValueError(f"Edge {edge_id} not found.")
        
    edge.distance = distance
    edge.is_open = is_open
    edge.crowd_factor = crowd_factor
    edge.accessibility_penalty = accessibility_penalty
    edge.delay_factor = delay_factor
    
    db.commit()
    db.refresh(edge)
    return edge

def delete_edge(db: Session, edge_id: int) -> dict:
    edge = db.query(Edge).filter(Edge.id == edge_id).first()
    if not edge:
        raise ValueError(f"Edge {edge_id} not found.")
    
    db.delete(edge)
    db.commit()
    return {"message": "Edge deleted successfully"}

def _ensure_faculty_profile(db: Session, user: User, full_name: Optional[str] = None) -> None:
    """Create a default Faculty profile and status record when a user has the FACULTY role."""
    existing_faculty = db.query(Faculty).filter(Faculty.user_id == user.id).first()
    if existing_faculty:
        return

    dept = db.query(Department).first()
    if not dept:
        dept = Department(name="General")
        db.add(dept)
        db.flush()

    faculty = Faculty(
        user_id=user.id,
        name=(full_name.strip() if full_name and full_name.strip() else user.username),
        email=user.email,
        department_id=dept.id,
        data_source="MANUAL",
    )
    db.add(faculty)
    db.flush()

    status_record = FacultyStatus(
        faculty_id=faculty.id,
        status=FacultyStatusEnum.FREE,
    )
    db.add(status_record)


def get_all_users(db: Session) -> List[User]:
    return db.query(User).order_by(User.id.asc()).all()


def create_user(
    db: Session,
    username: str,
    password: str,
    role: UserRole,
    email: Optional[str] = None,
    full_name: Optional[str] = None,
    department_id: Optional[int] = None,
    branch_id: Optional[int] = None,
    division_id: Optional[int] = None,
    year: Optional[str] = None,
) -> User:
    clean_username = username.strip() if username else ""
    if len(clean_username) < 3:
        raise ValueError("Username must be at least 3 characters.")

    if not password or len(password) < 4:
        raise ValueError("Password must be at least 4 characters.")

    clean_email = email.strip() if email and email.strip() else None

    existing_username = db.query(User).filter(func.lower(User.username) == clean_username.lower()).first()
    if existing_username:
        raise ValueError(f"Username '{clean_username}' is already taken.")

    if clean_email:
        existing_email = db.query(User).filter(func.lower(User.email) == clean_email.lower()).first()
        if existing_email:
            raise ValueError(f"Email '{clean_email}' is already registered.")

    if division_id is not None:
        div = db.query(Division).filter(Division.id == division_id).first()
        if not div:
            raise ValueError(f"Division {division_id} not found.")
        if branch_id is not None and div.branch_id != branch_id:
            raise ValueError("Division does not belong to the selected Branch.")
        if branch_id is None:
            branch_id = div.branch_id

    if branch_id is not None:
        branch = db.query(Branch).filter(Branch.id == branch_id).first()
        if not branch:
            raise ValueError(f"Branch {branch_id} not found.")
        if department_id is not None and branch.department_id != department_id:
            raise ValueError("Branch does not belong to the selected Department.")
        if department_id is None:
            department_id = branch.department_id

    if department_id is not None:
        dept = db.query(Department).filter(Department.id == department_id).first()
        if not dept:
            raise ValueError(f"Department {department_id} not found.")

    normalized_year = normalize_academic_year(year)

    user = User(
        username=clean_username,
        email=clean_email,
        password_hash=get_password_hash(password),
        role=role,
        department_id=department_id,
        branch_id=branch_id,
        division_id=division_id,
        year=normalized_year,
    )
    db.add(user)
    db.flush()

    if role == UserRole.FACULTY:
        _ensure_faculty_profile(db, user, full_name=full_name)

    db.commit()
    db.refresh(user)
    return user


def update_user_role(db: Session, target_user_id: int, new_role: UserRole, current_user_id: int) -> User:
    target_user = db.query(User).filter(User.id == target_user_id).first()
    if not target_user:
        raise ValueError(f"User {target_user_id} not found.")
        
    if target_user.id == current_user_id:
        raise ValueError("You cannot change your own role.")
        
    if target_user.role == UserRole.MANAGER and new_role != UserRole.MANAGER:
        # Check if they are the last manager
        manager_count = db.query(User).filter(User.role == UserRole.MANAGER).count()
        if manager_count <= 1:
            raise ValueError("Cannot demote the last manager in the system.")
            
    target_user.role = new_role
    if new_role == UserRole.FACULTY:
        _ensure_faculty_profile(db, target_user)

    db.commit()
    db.refresh(target_user)
    return target_user


def delete_user(db: Session, target_user_id: int, current_user_id: int) -> dict:
    target_user = db.query(User).filter(User.id == target_user_id).first()
    if not target_user:
        raise ValueError(f"User {target_user_id} not found.")

    if target_user.id == current_user_id:
        raise ValueError("You cannot delete your own account.")

    if target_user.role == UserRole.MANAGER:
        manager_count = db.query(User).filter(User.role == UserRole.MANAGER).count()
        if manager_count <= 1:
            raise ValueError("Cannot delete the last manager in the system.")

    faculty = db.query(Faculty).filter(Faculty.user_id == target_user.id).first()
    if faculty:
        db.query(FacultyStatus).filter(FacultyStatus.faculty_id == faculty.id).delete()
        db.delete(faculty)

    db.delete(target_user)
    db.commit()
    return {"message": f"User '{target_user.username}' deleted successfully"}
