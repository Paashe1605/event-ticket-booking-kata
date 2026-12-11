from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, StrictInt

from app.domain.entities import Booking, BookingStatus, BookingWithEvent, Event


class EventUpsertRequest(BaseModel):
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: Decimal
    seats_available: int
    banner_url: str | None = None
    logo_url: str | None = None


class EventResponse(BaseModel):
    id: str
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: Decimal
    seats_available: int
    banner_url: str | None = None
    logo_url: str | None = None

    @classmethod
    def from_domain(cls, event: Event) -> "EventResponse":
        return cls(
            id=event.id, event_code=event.event_code, name=event.name,
            venue=event.venue, category=event.category,
            event_datetime=event.event_datetime, ticket_price=event.ticket_price,
            seats_available=event.seats_available,
            banner_url=event.banner_url, logo_url=event.logo_url,
        )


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
            id=booking.id, user_id=booking.user_id, event_id=booking.event_id,
            tickets=booking.tickets, total_price=booking.total_price,
            booked_at=booking.booked_at, status=booking.status,
        )


class BookingWithEventResponse(BookingResponse):
    event_code: str
    event_name: str
    event_venue: str
    event_category: str
    event_datetime: datetime
    banner_url: str | None = None
    logo_url: str | None = None

    @classmethod
    def from_booking_with_event(
        cls, item: BookingWithEvent
    ) -> "BookingWithEventResponse":
        return cls(
            id=item.id, user_id=item.user_id, event_id=item.event_id,
            tickets=item.tickets, total_price=item.total_price,
            booked_at=item.booked_at, status=item.status,
            event_code=item.event_code, event_name=item.event_name,
            event_venue=item.event_venue, event_category=item.event_category,
            event_datetime=item.event_datetime,
            banner_url=item.banner_url, logo_url=item.logo_url,
        )
