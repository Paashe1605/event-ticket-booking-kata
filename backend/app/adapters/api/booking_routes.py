from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.adapters.api.dependencies import (
    get_booking_service,
    get_current_user,
    require_admin,
)
from app.adapters.api.schemas import (
    AddSeatsRequest,
    BookingResponse,
    BookingWithEventResponse,
    BookRequest,
    EventResponse,
)
from app.application.booking_service import BookingService
from app.domain.entities import User

router = APIRouter(prefix="/api", tags=["bookings"])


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
