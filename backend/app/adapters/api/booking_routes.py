from datetime import datetime
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, StrictInt

from app.adapters.api.dependencies import (
    get_booking_service,
    get_current_user,
    require_admin,
)
from app.adapters.api.event_routes import EventResponse
from app.application.booking_service import BookingService
from app.domain.entities import Booking, BookingStatus, User

router = APIRouter(prefix="/api/events", tags=["bookings"])


class BookRequest(BaseModel):
    tickets: StrictInt


class AddSeatsRequest(BaseModel):
    seats: StrictInt


class BookingResponse(BaseModel):
    id: str
    user_id: str
    event_id: str
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus

    @classmethod
    def from_domain(cls, booking: Booking) -> "BookingResponse":
        return cls(
            id=booking.id,
            user_id=booking.user_id,
            event_id=booking.event_id,
            tickets=booking.tickets,
            total_price=booking.total_price,
            booked_at=booking.booked_at,
            status=booking.status,
        )


@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_tickets(
    event_id: str,
    payload: BookRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> BookingResponse:
    booking = booking_service.book_tickets(
        current_user.id, event_id, payload.tickets
    )
    return BookingResponse.from_domain(booking)


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: str,
    payload: AddSeatsRequest,
    _: Annotated[User, Depends(require_admin)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> EventResponse:
    event = booking_service.add_seats(event_id, payload.seats)
    return EventResponse.from_domain(event)
