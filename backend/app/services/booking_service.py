from datetime import datetime, timezone
from decimal import Decimal
import threading

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking
from app.models.event import Event

# Fallback in-process lock for SQLite tests where row-level FOR UPDATE is a no-op
_sqlite_booking_lock = threading.Lock()


def _ensure_utc(dt: datetime) -> datetime:
    """Normalize naive datetimes (e.g. from SQLite) to UTC-aware."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _create_booking_tx(db: Session, user_id: int, event_id: int, quantity: int) -> Booking:
    if quantity <= 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Ticket quantity must be a positive whole number.",
        )

    event = db.query(Event).filter(Event.id == event_id).with_for_update().first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )

    now = datetime.now(timezone.utc)
    if _ensure_utc(event.event_datetime) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book tickets for a past event.",
        )

    if event.available_seats < quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {event.available_seats} seats available.",
        )

    event.available_seats -= quantity
    total_price = (Decimal(event.ticket_price) * quantity).quantize(Decimal("0.01"))

    booking = Booking(
        user_id=user_id,
        event_id=event.id,
        quantity=quantity,
        total_price=total_price,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.id == booking.id)
        .one()
    )


def create_booking(db: Session, user_id: int, event_id: int, quantity: int) -> Booking:
    """Book tickets atomically using row-level locking."""
    if db.bind and db.bind.dialect.name == "sqlite":
        with _sqlite_booking_lock:
            return _create_booking_tx(db, user_id, event_id, quantity)
    return _create_booking_tx(db, user_id, event_id, quantity)


def get_user_bookings(db: Session, user_id: int) -> list[Booking]:
    """Return all bookings belonging to the given user, newest first."""
    return (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc())
        .all()
    )


def cancel_booking(db: Session, user_id: int, booking_id: int) -> Booking:
    """Cancel a confirmed booking before the event starts and restore seats once."""
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id)
        .with_for_update()
        .first()
    )
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found.",
        )

    if booking.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own bookings.",
        )

    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled.",
        )

    event = db.query(Event).filter(Event.id == booking.event_id).with_for_update().first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated event not found.",
        )

    now = datetime.now(timezone.utc)
    if _ensure_utc(event.event_datetime) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has started.",
        )

    booking.status = "cancelled"
    booking.cancelled_at = now
    event.available_seats += booking.quantity
    db.commit()
    db.refresh(booking)
    return (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.id == booking.id)
        .one()
    )
