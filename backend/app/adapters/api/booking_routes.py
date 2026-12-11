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
from app.domain.entities import Booking, BookingStatus, BookingWithEvent, User

router = APIRouter(prefix="/api", tags=["bookings"])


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


class BookingWithEventResponse(BookingResponse):
    event_code: str
    event_name: str
    event_venue: str
    event_category: str
    event_datetime: datetime

    @classmethod
    def from_booking_with_event(
        cls, item: BookingWithEvent
    ) -> "BookingWithEventResponse":
        return cls(
            id=item.id,
            user_id=item.user_id,
            event_id=item.event_id,
            tickets=item.tickets,
            total_price=item.total_price,
            booked_at=item.booked_at,
            status=item.status,
            event_code=item.event_code,
            event_name=item.event_name,
            event_venue=item.event_venue,
            event_category=item.event_category,
            event_datetime=item.event_datetime,
        )


@router.post(
    "/events/{event_id}/book",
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


@router.post("/events/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: str,
    payload: AddSeatsRequest,
    _: Annotated[User, Depends(require_admin)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> EventResponse:
    event = booking_service.add_seats(event_id, payload.seats)
    return EventResponse.from_domain(event)


@router.get("/bookings/me", response_model=list[BookingWithEventResponse])
def list_my_bookings(
    current_user: Annotated[User, Depends(get_current_user)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> list[BookingWithEventResponse]:
    items = booking_service.list_user_bookings(current_user.id)
    return [BookingWithEventResponse.from_booking_with_event(i) for i in items]


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> BookingResponse:
    booking = booking_service.cancel_booking(current_user.id, booking_id)
    return BookingResponse.from_domain(booking)
