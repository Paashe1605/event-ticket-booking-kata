from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from app.application.booking_service import BookingService
from app.domain.entities import Booking, BookingStatus, BookingWithEvent, Event
from app.domain.exceptions import (
    AuthorizationError,
    ConflictError,
    NotFoundError,
    ValidationError,
)


class FakeClock:
    def __init__(self, current: datetime) -> None:
        self._current = current

    def now(self) -> datetime:
        return self._current


class FakeCancelStore:
    def __init__(self, event: Event, booking: Booking | None = None) -> None:
        self.events = {event.id: event}
        self.bookings = {booking.id: booking} if booking else {}

    def get_by_id(self, item_id: str):  # type: ignore[no-untyped-def]
        return self.bookings.get(item_id) or self.events.get(item_id)

    def list_by_user(self, user_id: str) -> list[BookingWithEvent]:
        return []

    def book_tickets(self, *args, **kwargs) -> Booking:  # type: ignore[no-untyped-def]
        raise NotImplementedError

    def add_seats(self, event_id: str, seats: int) -> Event:
        raise NotImplementedError

    def cancel_booking(
        self, booking_id: str, event_id: str, tickets: int
    ) -> Booking:
        b = self.bookings[booking_id]
        cancelled = Booking(
            id=b.id, user_id=b.user_id, event_id=b.event_id,
            tickets=b.tickets, total_price=b.total_price,
            booked_at=b.booked_at, status=BookingStatus.CANCELLED,
        )
        self.bookings[booking_id] = cancelled
        e = self.events[event_id]
        self.events[event_id] = Event(
            id=e.id, event_code=e.event_code, name=e.name, venue=e.venue,
            category=e.category, event_datetime=e.event_datetime,
            ticket_price=e.ticket_price, seats_available=e.seats_available + tickets,
        )
        return cancelled


def _make_service(
    now: datetime, event_dt: datetime, status: BookingStatus = BookingStatus.CONFIRMED
) -> tuple[BookingService, FakeCancelStore]:
    event = Event("evt-1", "C-1", "Show", "Hall", "music", event_dt, Decimal(25), 8)
    booking = Booking("bkg-1", "usr-1", "evt-1", 2, Decimal(50), now, status)
    store = FakeCancelStore(event, booking)
    event_repo = type("R", (), {"get_by_id": lambda _, eid: store.events.get(eid)})()
    return BookingService(event_repo, store, FakeClock(now)), store  # type: ignore[arg-type]


def test_owner_cancel_upcoming_booking_restores_seats() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    service, store = _make_service(now, now + timedelta(days=1))

    result = service.cancel_booking("usr-1", "bkg-1")

    assert result.status is BookingStatus.CANCELLED
    assert store.events["evt-1"].seats_available == 10


def test_cancel_by_non_owner_raises_authorization_error() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    service, store = _make_service(now, now + timedelta(days=1))

    with pytest.raises(AuthorizationError):
        service.cancel_booking("usr-other", "bkg-1")
    assert store.events["evt-1"].seats_available == 8


def test_double_cancel_raises_conflict_without_restoring_seats() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    service, store = _make_service(
        now, now + timedelta(days=1), status=BookingStatus.CANCELLED
    )

    with pytest.raises(ConflictError):
        service.cancel_booking("usr-1", "bkg-1")
    assert store.events["evt-1"].seats_available == 8


def test_cancel_after_event_start_or_missing_booking_raises_error() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    service, _ = _make_service(now, now)

    with pytest.raises(ValidationError):
        service.cancel_booking("usr-1", "bkg-1")
    with pytest.raises(NotFoundError):
        service.cancel_booking("usr-1", "missing")
