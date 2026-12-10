from datetime import datetime, timezone
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate


def create_event(db: Session, payload: EventCreate) -> Event:
    """Create a new event; raises 409 if event_code already exists."""
    code = payload.event_code.strip()
    existing = db.query(Event).filter(Event.event_code == code).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event code '{code}' already exists.",
        )

    event = Event(
        event_code=code,
        name=payload.name.strip(),
        venue=payload.venue.strip(),
        category=payload.category.strip(),
        description=payload.description,
        image_url=payload.image_url,
        event_datetime=payload.event_datetime,
        ticket_price=payload.ticket_price,
        available_seats=payload.available_seats,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def list_events(db: Session, include_past: bool = False) -> list[Event]:
    """List upcoming events (or all events if include_past=True) ordered by date."""
    query = db.query(Event)
    if not include_past:
        now = datetime.now(timezone.utc)
        query = query.filter(Event.event_datetime > now)
    return query.order_by(Event.event_datetime.asc()).all()


def get_event_or_404(db: Session, event_id: int) -> Event:
    """Fetch an event by ID or raise 404."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return event


def search_events(
    db: Session,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
) -> list[Event]:
    """Search upcoming events by name, venue, category, date range, and price range."""
    now = datetime.now(timezone.utc)
    query = db.query(Event).filter(Event.event_datetime > now)

    if name:
        query = query.filter(Event.name.ilike(f"%{name.strip()}%"))
    if venue:
        query = query.filter(Event.venue.ilike(f"%{venue.strip()}%"))
    if category:
        query = query.filter(Event.category.ilike(category.strip()))
    if start_date:
        query = query.filter(Event.event_datetime >= start_date)
    if end_date:
        query = query.filter(Event.event_datetime <= end_date)
    if min_price is not None:
        query = query.filter(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.filter(Event.ticket_price <= max_price)

    return query.order_by(Event.event_datetime.asc()).all()


def update_event(db: Session, event_id: int, payload: EventUpdate) -> Event:
    """Update an existing event."""
    event = get_event_or_404(db, event_id)
    updates = payload.model_dump(exclude_unset=True)

    if "event_code" in updates and updates["event_code"] is not None:
        new_code = updates["event_code"].strip()
        conflict = (
            db.query(Event)
            .filter(Event.event_code == new_code, Event.id != event_id)
            .first()
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Event code '{new_code}' already exists.",
            )
        updates["event_code"] = new_code

    for field, value in updates.items():
        setattr(event, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    """Delete an event by ID."""
    event = get_event_or_404(db, event_id)
    db.delete(event)
    db.commit()


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Increase available_seats for an event."""
    event = get_event_or_404(db, event_id)
    event.available_seats += seats
    db.commit()
    db.refresh(event)
    return event
