from sqlalchemy.orm import Session
from datetime import date, time, datetime
from models import AuditoriumSlot, AuditoriumStatusEnum

def get_schedule(db: Session, target_date: date):
    slots = db.query(AuditoriumSlot).filter(AuditoriumSlot.date == target_date).order_by(AuditoriumSlot.start_time).all()
    
    results = []
    for slot in slots:
        results.append({
            "id": slot.id,
            "date": slot.date.isoformat(),
            "start_time": slot.start_time.strftime("%H:%M:%S"),
            "end_time": slot.end_time.strftime("%H:%M:%S"),
            "status": slot.status.value,
            "event_name": slot.event_name,
            "data_source": slot.data_source,
            "note": slot.note
        })
    return results

def get_schedule_range(db: Session, start_date: date, end_date: date):
    slots = db.query(AuditoriumSlot).filter(
        AuditoriumSlot.date >= start_date,
        AuditoriumSlot.date <= end_date
    ).order_by(AuditoriumSlot.date, AuditoriumSlot.start_time).all()
    
    results = []
    for slot in slots:
        results.append({
            "id": slot.id,
            "date": slot.date.isoformat(),
            "start_time": slot.start_time.strftime("%H:%M:%S"),
            "end_time": slot.end_time.strftime("%H:%M:%S"),
            "status": slot.status.value,
            "event_name": slot.event_name,
            "data_source": slot.data_source,
            "note": slot.note
        })
    return results

def validate_time_window(start_time: time, end_time: time):
    if start_time < time(8, 0) or end_time > time(18, 0):
        raise ValueError("Booking must be within operating window (08:00 - 18:00)")
    if start_time >= end_time:
        raise ValueError("Start time must be strictly before end time")
        
    # Calculate duration in hours
    start_dt = datetime.combine(date.today(), start_time)
    end_dt = datetime.combine(date.today(), end_time)
    duration_hours = (end_dt - start_dt).total_seconds() / 3600.0
    
    if duration_hours < 2.0 or duration_hours > 3.0:
        raise ValueError("Booking duration must be strictly between 2 and 3 hours")

def validate_overlap(db: Session, target_date: date, start_time: time, end_time: time, exclude_id: int = None):
    holiday_slot = db.query(AuditoriumSlot).filter(
        AuditoriumSlot.date == target_date,
        AuditoriumSlot.status == AuditoriumStatusEnum.HOLIDAY
    ).first()
    
    if holiday_slot and (exclude_id is None or holiday_slot.id != exclude_id):
        raise ValueError("Cannot book on a HOLIDAY")

    query = db.query(AuditoriumSlot).filter(
        AuditoriumSlot.date == target_date,
        AuditoriumSlot.start_time < end_time,
        AuditoriumSlot.end_time > start_time
    )
    if exclude_id is not None:
        query = query.filter(AuditoriumSlot.id != exclude_id)
        
    overlapping = query.first()
    if overlapping:
        raise ValueError(f"Time slot overlaps with an existing {overlapping.status.value}")

def add_booking(db: Session, target_date: date, start_time: time, end_time: time, note: str, status: AuditoriumStatusEnum, event_name: str = None, data_source: str = "DEMO"):
    validate_time_window(start_time, end_time)
    validate_overlap(db, target_date, start_time, end_time)
    
    new_slot = AuditoriumSlot(
        date=target_date,
        start_time=start_time,
        end_time=end_time,
        status=status,
        event_name=event_name,
        data_source=data_source,
        note=note
    )
    db.add(new_slot)
    db.commit()
    db.refresh(new_slot)
    return new_slot

def update_booking(db: Session, slot_id: int, target_date: date, start_time: time, end_time: time, note: str, status: AuditoriumStatusEnum, event_name: str = None, data_source: str = "DEMO"):
    slot = db.query(AuditoriumSlot).filter(AuditoriumSlot.id == slot_id).first()
    if not slot:
        raise ValueError("Booking not found")
        
    validate_time_window(start_time, end_time)
    validate_overlap(db, target_date, start_time, end_time, exclude_id=slot_id)
    
    slot.date = target_date
    slot.start_time = start_time
    slot.end_time = end_time
    slot.note = note
    slot.status = status
    slot.event_name = event_name
    slot.data_source = data_source
    
    db.commit()
    db.refresh(slot)
    return slot

def delete_booking(db: Session, slot_id: int):
    slot = db.query(AuditoriumSlot).filter(AuditoriumSlot.id == slot_id).first()
    if not slot:
        raise ValueError("Booking not found")
        
    db.delete(slot)
    db.commit()
    return {"message": "Deleted successfully"}

def mark_holiday(db: Session, target_date: date):
    existing = db.query(AuditoriumSlot).filter(AuditoriumSlot.date == target_date).all()
    if existing:
        for e in existing:
            if e.status != AuditoriumStatusEnum.HOLIDAY:
                raise ValueError("Cannot mark as HOLIDAY because bookings exist on this date. Please delete them first.")
    
    holiday_slot = db.query(AuditoriumSlot).filter(
        AuditoriumSlot.date == target_date,
        AuditoriumSlot.status == AuditoriumStatusEnum.HOLIDAY
    ).first()
    
    if not holiday_slot:
        holiday_slot = AuditoriumSlot(
            date=target_date,
            start_time=time(8, 0),
            end_time=time(18, 0),
            status=AuditoriumStatusEnum.HOLIDAY,
            data_source="DEMO",
            note="HOLIDAY"
        )
        db.add(holiday_slot)
        db.commit()
        db.refresh(holiday_slot)
        
    return holiday_slot
