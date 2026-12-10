from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.user import User
from app.routes.dependencies import get_current_user
from app.schemas.booking import BookingResponse
from app.services import booking_service

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


@router.get("/me", response_model=list[BookingResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BookingResponse]:
    """List all bookings for the authenticated user."""
    return booking_service.get_user_bookings(db, current_user.id)


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    """Cancel a booking owned by the authenticated user."""
    return booking_service.cancel_booking(db, current_user.id, booking_id)
