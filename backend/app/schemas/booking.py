from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, StrictInt


class BookingCreate(BaseModel):
    """Schema for booking tickets; quantity must be a positive whole number."""

    quantity: StrictInt = Field(..., gt=0)


class BookingEventSummary(BaseModel):
    """Compact event info embedded in booking responses."""

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: Decimal

    model_config = ConfigDict(from_attributes=True)


class BookingResponse(BaseModel):
    """Booking details returned to the user."""

    id: int
    user_id: int
    event_id: int
    quantity: int
    total_price: Decimal
    status: str
    booked_at: datetime
    cancelled_at: datetime | None
    event: BookingEventSummary

    model_config = ConfigDict(from_attributes=True)
