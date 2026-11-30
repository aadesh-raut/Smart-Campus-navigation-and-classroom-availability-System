import os
from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc
from models import (
    Notification, NotificationTarget, NotificationReadStatus, 
    User, UserRole, Faculty, FacultyAssignment, Department, Branch, Division
)
from services.academic_structure import normalize_academic_year

def create_notification(
    db: Session,
    author: User,
    title: str,
    description: str,
    department_id: Optional[int] = None,
    branch_id: Optional[int] = None,
    division_ids: Optional[List[int]] = None,
    year: Optional[str] = None,
    priority: Optional[str] = "NORMAL",
    expires_at: Optional[datetime] = None,
    attachment_url: Optional[str] = None,
    attachment_name: Optional[str] = None,
    attachment_type: Optional[str] = None
) -> Notification:
    normalized_year = normalize_academic_year(year)
    clean_priority = (priority or "NORMAL").strip().upper()
    if clean_priority not in ("LOW", "NORMAL", "HIGH", "URGENT"):
        clean_priority = "NORMAL"

    clean_title = title.strip() if title else ""
    if not clean_title:
        raise ValueError("Notification title is required.")

    clean_desc = description.strip() if description else ""
    if not clean_desc:
        raise ValueError("Notification description is required.")

    # 1. Permission Validation for Faculty
    if author.role == UserRole.FACULTY:
        faculty = db.query(Faculty).filter(Faculty.user_id == author.id).first()
        if not faculty:
            raise ValueError("Faculty profile not found for user.")

        authorized_branch_ids = {a.branch_id for a in faculty.assignments}
        if branch_id and branch_id not in authorized_branch_ids:
            raise ValueError("Unauthorized: You are not assigned to teach the selected branch.")

        if not division_ids or len(division_ids) == 0:
            raise ValueError("Faculty members must select at least one authorized division.")

        # Check all requested divisions (and optional branch/year) are authorized
        for d_id in division_ids:
            matching = [
                a for a in faculty.assignments
                if a.division_id == d_id
                and (not branch_id or a.branch_id == branch_id)
                and (a.year is None or normalized_year is None or a.year == normalized_year)
            ]
            if not matching:
                div = db.query(Division).filter(Division.id == d_id).first()
                div_name = div.name if div else str(d_id)
                year_msg = f" ({normalized_year})" if normalized_year else ""
                raise ValueError(f"Unauthorized: You are not assigned to Division {div_name}{year_msg}.")

    # 2. Create the notification entity
    notif = Notification(
        title=clean_title,
        description=clean_desc,
        author_id=author.id,
        author_role=author.role,
        priority=clean_priority,
        expires_at=expires_at,
        attachment_url=attachment_url,
        attachment_name=attachment_name,
        attachment_type=attachment_type
    )
    db.add(notif)
    db.flush()

    # 3. Create targets
    if division_ids and len(division_ids) > 0:
        for d_id in division_ids:
            div = db.query(Division).filter(Division.id == d_id).first()
            b_id = div.branch_id if div else branch_id
            dept_id = div.branch.department_id if (div and div.branch) else department_id
            target = NotificationTarget(
                notification_id=notif.id,
                department_id=dept_id,
                branch_id=b_id,
                division_id=d_id,
                year=normalized_year,
                target_type="DIVISION"
            )
            db.add(target)
    elif branch_id:
        branch = db.query(Branch).filter(Branch.id == branch_id).first()
        dept_id = branch.department_id if branch else department_id
        target = NotificationTarget(
            notification_id=notif.id,
            department_id=dept_id,
            branch_id=branch_id,
            division_id=None,
            year=normalized_year,
            target_type="BRANCH"
        )
        db.add(target)
    elif department_id:
        target = NotificationTarget(
            notification_id=notif.id,
            department_id=department_id,
            branch_id=None,
            division_id=None,
            year=normalized_year,
            target_type="DEPARTMENT"
        )
        db.add(target)
    else:
        # Broadcast to all (Manager only)
        if author.role != UserRole.MANAGER:
            raise ValueError("Only Managers can broadcast notifications to all departments.")
        target = NotificationTarget(
            notification_id=notif.id,
            department_id=None,
            branch_id=None,
            division_id=None,
            year=normalized_year,
            target_type="ALL"
        )
        db.add(target)

    db.commit()
    db.refresh(notif)
    return notif

def get_notifications_for_user(db: Session, current_user: User) -> List[Dict[str, Any]]:
    """Retrieve notifications according to role and student academic filtering."""
    now = datetime.utcnow()
    query = db.query(Notification).filter(
        or_(Notification.expires_at == None, Notification.expires_at > now)
    )

    if current_user.role == UserRole.STUDENT:
        # Filter strictly for student's registered department, branch, year, and division
        stu_dept_id = current_user.department_id
        stu_branch_id = current_user.branch_id
        stu_div_id = current_user.division_id
        stu_year = current_user.year

        year_match = (
            or_(NotificationTarget.year == None, NotificationTarget.year == stu_year)
            if stu_year
            else (NotificationTarget.year == None)
        )

        # Student matches targets:
        # 1. target_type == 'ALL' (dept_id is None)
        # 2. target_type == 'DEPARTMENT' and dept_id == stu_dept_id
        # 3. target_type == 'BRANCH' and branch_id == stu_branch_id
        # 4. target_type == 'DIVISION' and division_id == stu_div_id
        target_conditions = [
            and_(NotificationTarget.target_type == "ALL", year_match)
        ]

        if stu_dept_id:
            target_conditions.append(
                and_(
                    NotificationTarget.target_type == "DEPARTMENT",
                    NotificationTarget.department_id == stu_dept_id,
                    year_match
                )
            )
        if stu_branch_id:
            target_conditions.append(
                and_(
                    NotificationTarget.target_type == "BRANCH",
                    NotificationTarget.branch_id == stu_branch_id,
                    year_match
                )
            )
        if stu_div_id:
            target_conditions.append(
                and_(
                    NotificationTarget.target_type == "DIVISION",
                    NotificationTarget.division_id == stu_div_id,
                    year_match
                )
            )

        matching_notif_ids = db.query(NotificationTarget.notification_id).filter(
            or_(*target_conditions)
        ).distinct().all()
        id_list = [row[0] for row in matching_notif_ids]

        if not id_list:
            return []

        notifications = query.filter(Notification.id.in_(id_list)).order_by(desc(Notification.created_at)).all()

    elif current_user.role == UserRole.FACULTY:
        # Faculty sees notifications they published + broad/department notifications for their scope
        faculty = db.query(Faculty).filter(Faculty.user_id == current_user.id).first()
        assigned_div_ids = [a.division_id for a in faculty.assignments] if faculty else []
        assigned_dept_ids = list({a.department_id for a in faculty.assignments}) if faculty else []

        faculty_filters = [
            Notification.author_id == current_user.id,
            Notification.targets.any(NotificationTarget.target_type == "ALL"),
        ]
        if assigned_div_ids:
            faculty_filters.append(
                Notification.targets.any(NotificationTarget.division_id.in_(assigned_div_ids))
            )
        if assigned_dept_ids:
            faculty_filters.append(
                Notification.targets.any(
                    and_(
                        NotificationTarget.target_type == "DEPARTMENT",
                        NotificationTarget.department_id.in_(assigned_dept_ids),
                    )
                )
            )

        notifications = query.filter(or_(*faculty_filters)).order_by(desc(Notification.created_at)).all()

    else:
        # Manager sees all active notifications
        notifications = query.order_by(desc(Notification.created_at)).all()

    # Read status set for current user
    read_set = set(
        row[0] for row in db.query(NotificationReadStatus.notification_id).filter(
            NotificationReadStatus.user_id == current_user.id
        ).all()
    )

    results = []
    for n in notifications:
        targets_info = []
        for t in n.targets:
            year_part = f" > {t.year}" if t.year else ""
            if t.department and t.branch and t.division:
                formatted = f"{t.department.name} > {t.branch.name}{year_part} > Div {t.division.name}"
            elif t.department and t.branch:
                formatted = f"{t.department.name} > {t.branch.name}{year_part}"
            elif t.department:
                formatted = f"{t.department.name}{year_part}"
            elif t.year:
                formatted = f"All Campus ({t.year})"
            else:
                formatted = "All Campus"

            targets_info.append({
                "target_type": t.target_type,
                "department_id": t.department_id,
                "department_name": t.department.name if t.department else "All Departments",
                "branch_id": t.branch_id,
                "branch_name": t.branch.name if t.branch else "All Branches",
                "division_id": t.division_id,
                "division_name": f"Division {t.division.name}" if t.division else None,
                "year": t.year,
                "formatted_target": formatted
            })

        target_summary = ", ".join(
            dict.fromkeys(t["formatted_target"] for t in targets_info)
        ) if targets_info else "All Campus"

        author_name = n.author.username if n.author else "Administrator"
        if n.author and n.author.role == UserRole.FACULTY:
            fac = db.query(Faculty).filter(Faculty.user_id == n.author.id).first()
            if fac:
                author_name = fac.name

        results.append({
            "id": n.id,
            "title": n.title,
            "description": n.description,
            "priority": n.priority or "NORMAL",
            "created_at": n.created_at.isoformat() if n.created_at else None,
            "expires_at": n.expires_at.isoformat() if n.expires_at else None,
            "attachment_url": n.attachment_url,
            "attachment_name": n.attachment_name,
            "attachment_type": n.attachment_type,
            "author_id": n.author_id,
            "author_name": author_name,
            "author_role": n.author.role.value if n.author else "MANAGER",
            "is_read": n.id in read_set,
            "target_summary": target_summary,
            "targets": targets_info
        })

    return results

def mark_notification_as_read(db: Session, notification_id: int, user_id: int) -> dict:
    existing = db.query(NotificationReadStatus).filter(
        NotificationReadStatus.notification_id == notification_id,
        NotificationReadStatus.user_id == user_id
    ).first()
    if not existing:
        status_entry = NotificationReadStatus(
            notification_id=notification_id,
            user_id=user_id
        )
        db.add(status_entry)
        db.commit()
    return {"message": "Notification marked as read."}

def delete_notification(db: Session, notification_id: int, current_user: User) -> dict:
    notif = db.query(Notification).filter(Notification.id == notification_id).first()
    if not notif:
        raise ValueError(f"Notification {notification_id} not found.")

    if current_user.role != UserRole.MANAGER and notif.author_id != current_user.id:
        raise ValueError("Unauthorized: You can only delete notifications you authored.")

    if notif.attachment_url and notif.attachment_url.startswith("/uploads/"):
        file_path = os.path.join(".", notif.attachment_url.lstrip("/"))
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass

    db.delete(notif)
    db.commit()
    return {"message": f"Notification '{notif.title}' deleted successfully."}
