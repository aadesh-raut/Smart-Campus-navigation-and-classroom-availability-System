import os
from datetime import date, time
from typing import List, Optional
from sqlalchemy.orm import Session
from models import CampusEvent, User

def get_events(db: Session) -> List[CampusEvent]:
    """Retrieve all campus events ordered by event date and start time."""
    return db.query(CampusEvent).order_by(CampusEvent.event_date.asc(), CampusEvent.start_time.asc()).all()

def get_event_by_id(db: Session, event_id: int) -> Optional[CampusEvent]:
    return db.query(CampusEvent).filter(CampusEvent.id == event_id).first()

def create_event(
    db: Session,
    title: str,
    event_date: date,
    start_time: time,
    end_time: time,
    description: Optional[str] = None,
    venue: Optional[str] = None,
    poster_url: Optional[str] = None,
    document_name: Optional[str] = None,
    created_by_id: Optional[int] = None
) -> CampusEvent:
    if not title or not title.strip():
        raise ValueError("Event title/name is required.")
    
    if start_time >= end_time:
        raise ValueError("End time must be after start time.")

    event = CampusEvent(
        title=title.strip(),
        description=description.strip() if description else None,
        event_date=event_date,
        start_time=start_time,
        end_time=end_time,
        venue=venue.strip() if venue else "Main Campus",
        poster_url=poster_url,
        document_name=document_name,
        created_by_id=created_by_id
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event

def delete_event(db: Session, event_id: int) -> dict:
    event = db.query(CampusEvent).filter(CampusEvent.id == event_id).first()
    if not event:
        raise ValueError(f"Event with ID {event_id} not found.")

    # If the event has an uploaded file in uploads/, we can clean it up
    if event.poster_url and event.poster_url.startswith("/uploads/events/"):
        file_path = os.path.join(".", event.poster_url.lstrip("/"))
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass

    db.delete(event)
    db.commit()
    return {"message": f"Event '{event.title}' deleted successfully."}
