from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional, Dict, Any
from models import Department, Branch, Division, Faculty, FacultyAssignment, User, UserRole

ACADEMIC_YEARS = ["FY", "SY", "TY", "Last Year"]


def normalize_academic_year(year: Optional[str]) -> Optional[str]:
    """Validate and normalize academic year labels (FY, SY, TY, Last Year)."""
    if not year or not str(year).strip():
        return None
    cleaned = str(year).strip()
    mapping = {
        "fy": "FY",
        "first year": "FY",
        "sy": "SY",
        "second year": "SY",
        "ty": "TY",
        "third year": "TY",
        "ly": "Last Year",
        "last year": "Last Year",
        "final year": "Last Year",
    }
    normalized = mapping.get(cleaned.lower())
    if not normalized:
        raise ValueError(f"Invalid academic year '{year}'. Must be one of: {', '.join(ACADEMIC_YEARS)}.")
    return normalized


def get_academic_structure(db: Session) -> List[Dict[str, Any]]:
    """Retrieve full hierarchical academic tree: Departments -> Branches -> Divisions & Years."""
    departments = db.query(Department).order_by(Department.name.asc()).all()
    result = []
    for dept in departments:
        branches_data = []
        for branch in sorted(dept.branches, key=lambda b: b.name):
            divisions_data = []
            for div in sorted(branch.divisions, key=lambda d: d.name):
                # Count assigned faculties
                fac_count = db.query(FacultyAssignment).filter(FacultyAssignment.division_id == div.id).count()
                # Count assigned students
                student_count = db.query(User).filter(User.division_id == div.id).count()
                divisions_data.append({
                    "id": div.id,
                    "name": div.name,
                    "branch_id": branch.id,
                    "faculty_count": fac_count,
                    "student_count": student_count
                })
            branches_data.append({
                "id": branch.id,
                "name": branch.name,
                "code": branch.code,
                "department_id": dept.id,
                "years": ACADEMIC_YEARS,
                "divisions": divisions_data
            })
        result.append({
            "id": dept.id,
            "name": dept.name,
            "code": dept.code,
            "years": ACADEMIC_YEARS,
            "branches": branches_data
        })
    return result

def create_department(db: Session, name: str, code: Optional[str] = None) -> Department:
    clean_name = name.strip() if name else ""
    if not clean_name:
        raise ValueError("Department name is required.")
    existing = db.query(Department).filter(func.lower(Department.name) == clean_name.lower()).first()
    if existing:
        raise ValueError(f"Department '{clean_name}' already exists.")
    dept = Department(name=clean_name, code=code.strip().upper() if code else None)
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept

def update_department(db: Session, dept_id: int, name: str, code: Optional[str] = None) -> Department:
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise ValueError(f"Department {dept_id} not found.")
    clean_name = name.strip()
    if not clean_name:
        raise ValueError("Department name cannot be empty.")
    dept.name = clean_name
    dept.code = code.strip().upper() if code else None
    db.commit()
    db.refresh(dept)
    return dept

def delete_department(db: Session, dept_id: int) -> dict:
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise ValueError(f"Department {dept_id} not found.")
    db.delete(dept)
    db.commit()
    return {"message": f"Department '{dept.name}' deleted successfully."}

def create_branch(db: Session, department_id: int, name: str, code: Optional[str] = None) -> Branch:
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise ValueError(f"Department {department_id} not found.")
    clean_name = name.strip()
    if not clean_name:
        raise ValueError("Branch name is required.")
    existing = db.query(Branch).filter(
        Branch.department_id == department_id,
        func.lower(Branch.name) == clean_name.lower()
    ).first()
    if existing:
        raise ValueError(f"Branch '{clean_name}' already exists in {dept.name}.")
    branch = Branch(
        name=clean_name,
        code=code.strip().upper() if code else None,
        department_id=department_id
    )
    db.add(branch)
    db.commit()
    db.refresh(branch)
    return branch

def update_branch(db: Session, branch_id: int, name: str, code: Optional[str] = None) -> Branch:
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if not branch:
        raise ValueError(f"Branch {branch_id} not found.")
    clean_name = name.strip()
    if not clean_name:
        raise ValueError("Branch name cannot be empty.")
    branch.name = clean_name
    branch.code = code.strip().upper() if code else None
    db.commit()
    db.refresh(branch)
    return branch

def delete_branch(db: Session, branch_id: int) -> dict:
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if not branch:
        raise ValueError(f"Branch {branch_id} not found.")
    db.delete(branch)
    db.commit()
    return {"message": f"Branch '{branch.name}' deleted successfully."}

def create_division(db: Session, branch_id: int, name: str) -> Division:
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if not branch:
        raise ValueError(f"Branch {branch_id} not found.")
    clean_name = name.strip().upper()
    if not clean_name:
        raise ValueError("Division name (e.g. A, B, C) is required.")
    existing = db.query(Division).filter(
        Division.branch_id == branch_id,
        func.upper(Division.name) == clean_name
    ).first()
    if existing:
        raise ValueError(f"Division '{clean_name}' already exists in branch {branch.name}.")
    div = Division(name=clean_name, branch_id=branch_id)
    db.add(div)
    db.commit()
    db.refresh(div)
    return div

def update_division(db: Session, div_id: int, name: str) -> Division:
    div = db.query(Division).filter(Division.id == div_id).first()
    if not div:
        raise ValueError(f"Division {div_id} not found.")
    clean_name = name.strip().upper()
    if not clean_name:
        raise ValueError("Division name cannot be empty.")
    div.name = clean_name
    db.commit()
    db.refresh(div)
    return div

def delete_division(db: Session, div_id: int) -> dict:
    div = db.query(Division).filter(Division.id == div_id).first()
    if not div:
        raise ValueError(f"Division {div_id} not found.")
    db.delete(div)
    db.commit()
    return {"message": f"Division '{div.name}' deleted successfully."}

def get_faculty_assignment_list(db: Session) -> List[Dict[str, Any]]:
    """Retrieve all faculty members with their structured academic assignments."""
    faculties = db.query(Faculty).order_by(Faculty.name.asc()).all()
    results = []
    for fac in faculties:
        assignments_data = []
        for a in fac.assignments:
            assignments_data.append({
                "id": a.id,
                "assignment_id": a.id,
                "department_id": a.department_id,
                "department_name": a.department.name if a.department else None,
                "branch_id": a.branch_id,
                "branch_name": a.branch.name if a.branch else None,
                "branch_code": a.branch.code if a.branch else None,
                "division_id": a.division_id,
                "division_name": a.division.name if a.division else None,
                "year": a.year
            })
        dept_name = fac.department.name if fac.department else None
        results.append({
            "faculty_id": fac.id,
            "faculty_name": fac.name,
            "name": fac.name,
            "email": fac.email,
            "user_id": fac.user_id,
            "username": fac.user.username if fac.user else None,
            "base_department_id": fac.department_id,
            "base_department_name": dept_name,
            "department_name": dept_name,
            "assignments": assignments_data
        })
    return results

def assign_faculty_divisions(
    db: Session,
    faculty_id: int,
    department_id: int,
    branch_id: int,
    division_ids: List[int],
    year: Optional[str] = None
) -> List[FacultyAssignment]:
    """Manager assigns a faculty member to one or multiple divisions under a branch/department."""
    normalized_year = normalize_academic_year(year)
    faculty = db.query(Faculty).filter(Faculty.id == faculty_id).first()
    if not faculty:
        raise ValueError(f"Faculty {faculty_id} not found.")
    
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise ValueError(f"Department {department_id} not found.")

    branch = db.query(Branch).filter(Branch.id == branch_id, Branch.department_id == department_id).first()
    if not branch:
        raise ValueError("Branch does not belong to the selected Department.")

    if not division_ids:
        raise ValueError("At least one division must be selected.")

    created = []
    for div_id in division_ids:
        div = db.query(Division).filter(Division.id == div_id, Division.branch_id == branch_id).first()
        if not div:
            continue
        # Avoid duplicate assignment
        existing = db.query(FacultyAssignment).filter(
            FacultyAssignment.faculty_id == faculty_id,
            FacultyAssignment.division_id == div_id,
            FacultyAssignment.year == normalized_year
        ).first()
        if not existing:
            assignment = FacultyAssignment(
                faculty_id=faculty_id,
                department_id=department_id,
                branch_id=branch_id,
                division_id=div_id,
                year=normalized_year
            )
            db.add(assignment)
            created.append(assignment)

    db.commit()
    for a in created:
        db.refresh(a)
    return created

def remove_faculty_assignment(db: Session, assignment_id: int) -> dict:
    assignment = db.query(FacultyAssignment).filter(FacultyAssignment.id == assignment_id).first()
    if not assignment:
        raise ValueError(f"Assignment {assignment_id} not found.")
    db.delete(assignment)
    db.commit()
    return {"message": "Faculty assignment removed."}

def clear_faculty_assignments(db: Session, faculty_id: int) -> dict:
    db.query(FacultyAssignment).filter(FacultyAssignment.faculty_id == faculty_id).delete()
    db.commit()
    return {"message": f"All assignments for faculty {faculty_id} cleared."}

def get_faculty_authorized_assignments(db: Session, user_id: int) -> Dict[str, Any]:
    """Retrieve authorized academic scope for logged-in faculty member."""
    faculty = db.query(Faculty).filter(Faculty.user_id == user_id).first()
    if not faculty:
        return {"faculty_id": None, "departments": [], "branches": [], "divisions": []}

    assignments = faculty.assignments
    departments_map = {}
    branches_map = {}
    divisions_list = []

    for a in assignments:
        if a.department and a.department.id not in departments_map:
            departments_map[a.department.id] = {
                "id": a.department.id,
                "name": a.department.name,
                "code": a.department.code
            }
        if a.branch and a.branch.id not in branches_map:
            branches_map[a.branch.id] = {
                "id": a.branch.id,
                "name": a.branch.name,
                "code": a.branch.code,
                "department_id": a.department_id
            }
        if a.division:
            year_label = f" > {a.year}" if a.year else ""
            divisions_list.append({
                "id": a.division.id,
                "name": a.division.name,
                "branch_id": a.branch_id,
                "department_id": a.department_id,
                "year": a.year,
                "label": f"{a.department.name} > {a.branch.name}{year_label} > Div {a.division.name}"
            })

    return {
        "faculty_id": faculty.id,
        "faculty_name": faculty.name,
        "departments": list(departments_map.values()),
        "branches": list(branches_map.values()),
        "years": ACADEMIC_YEARS,
        "divisions": divisions_list
    }

def assign_student_academic_group(
    db: Session,
    user_id: int,
    department_id: Optional[int],
    branch_id: Optional[int],
    division_id: Optional[int],
    year: Optional[str] = None
) -> User:
    """Manager assigns a student user to their Department, Branch, Year, and Division."""
    normalized_year = normalize_academic_year(year)
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise ValueError(f"User {user_id} not found.")

    if division_id:
        div = db.query(Division).filter(Division.id == division_id).first()
        if not div:
            raise ValueError(f"Division {division_id} not found.")
        if branch_id and div.branch_id != branch_id:
            raise ValueError("Division does not belong to the selected Branch.")
        if not branch_id:
            branch_id = div.branch_id

    if branch_id:
        branch = db.query(Branch).filter(Branch.id == branch_id).first()
        if not branch:
            raise ValueError(f"Branch {branch_id} not found.")
        if department_id and branch.department_id != department_id:
            raise ValueError("Branch does not belong to the selected Department.")
        if not department_id:
            department_id = branch.department_id

    if department_id:
        dept = db.query(Department).filter(Department.id == department_id).first()
        if not dept:
            raise ValueError(f"Department {department_id} not found.")

    user.department_id = department_id
    user.branch_id = branch_id
    user.division_id = division_id
    user.year = normalized_year
    db.commit()
    db.refresh(user)
    return user
