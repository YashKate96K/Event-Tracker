from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field


class EventCreate(BaseModel):
    """Schema for creating a new event."""

    event_code: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=2, max_length=200)
    venue: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=100)
    description: str | None = None
    image_url: str | None = Field(default=None, max_length=500)
    event_datetime: datetime
    ticket_price: Decimal = Field(..., ge=0)
    available_seats: int = Field(..., ge=0)


class EventUpdate(BaseModel):
    """Schema for updating an existing event."""

    event_code: str | None = Field(default=None, min_length=2, max_length=50)
    name: str | None = Field(default=None, min_length=2, max_length=200)
    venue: str | None = Field(default=None, min_length=2, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = None
    image_url: str | None = Field(default=None, max_length=500)
    event_datetime: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, ge=0)
    available_seats: int | None = Field(default=None, ge=0)


class AddSeatsRequest(BaseModel):
    """Schema for adding seats to an event."""

    seats: int = Field(..., gt=0)


class EventResponse(BaseModel):
    """Public event representation."""

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    description: str | None
    image_url: str | None
    event_datetime: datetime
    ticket_price: Decimal
    available_seats: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
