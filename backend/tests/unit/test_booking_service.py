import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from app.application.booking_service import BookingService
from app.domain.entities import Booking, BookingStatus, Event
from app.domain.exceptions import ConflictError, NotFoundError, ValidationError


class FakeClock:
    def __init__(self, current: datetime) -> None:
        self._current = current

    def now(self) -> datetime:
        return self._current


class FakeBookingStore:
    def __init__(self, event: Event | None = None) -> None:
        self.events: dict[str, Event] = {event.id: event} if event else {}
        self.bookings: list[Booking] = []

    def get_by_id(self, event_id: str) -> Event | None:
        return self.events.get(event_id)

    def book_tickets(
        self,
        user_id: str,
        event_id: str,
        tickets: int,
        total_price: Decimal,
        booked_at: datetime,
    ) -> Booking:
        event = self.events[event_id]
        self.events[event_id] = Event(
            id=event.id,
            event_code=event.event_code,
            name=event.name,
            venue=event.venue,
            category=event.category,
            event_datetime=event.event_datetime,
            ticket_price=event.ticket_price,
            seats_available=event.seats_available - tickets,
        )
        booking = Booking(
            id=str(uuid.uuid4()),
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price=total_price,
            booked_at=booked_at,
            status=BookingStatus.CONFIRMED,
        )
        self.bookings.append(booking)
        return booking

    def add_seats(self, event_id: str, seats: int) -> Event:
        event = self.events.get(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        updated = Event(
            id=event.id,
            event_code=event.event_code,
            name=event.name,
            venue=event.venue,
            category=event.category,
            event_datetime=event.event_datetime,
            ticket_price=event.ticket_price,
            seats_available=event.seats_available + seats,
        )
        self.events[event_id] = updated
        return updated


def _sample_event(
    dt: datetime, seats: int = 10, price: Decimal = Decimal("49.90")
) -> Event:
    return Event(
        id="evt-1",
        event_code="CONF-1",
        name="Summit",
        venue="Hall",
        category="conference",
        event_datetime=dt,
        ticket_price=price,
        seats_available=seats,
    )


def test_book_tickets_decrements_seats_and_snapshots_total_price() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    store = FakeBookingStore(_sample_event(now + timedelta(days=2), seats=10))
    service = BookingService(store, store, FakeClock(now))  # type: ignore[arg-type]

    booking = service.book_tickets("usr-1", "evt-1", 3)

    assert booking.status is BookingStatus.CONFIRMED
    assert booking.tickets == 3
    assert booking.total_price == Decimal("149.70")
    assert store.events["evt-1"].seats_available == 7
    store.events["evt-1"] = _sample_event(
        now + timedelta(days=2), seats=7, price=Decimal("99.00")
    )
    assert booking.total_price == Decimal("149.70")


@pytest.mark.parametrize("bad_tickets", [0, -2, True])
def test_book_tickets_rejects_invalid_counts_without_mutating_seats(
    bad_tickets: int | bool,
) -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    store = FakeBookingStore(_sample_event(now + timedelta(days=2), seats=5))
    service = BookingService(store, store, FakeClock(now))  # type: ignore[arg-type]

    with pytest.raises(ValidationError):
        service.book_tickets("usr-1", "evt-1", bad_tickets)  # type: ignore[arg-type]

    assert store.events["evt-1"].seats_available == 5


def test_book_tickets_rejects_oversell_and_past_or_started_events() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    store = FakeBookingStore(_sample_event(now + timedelta(days=2), seats=2))
    service = BookingService(store, store, FakeClock(now))  # type: ignore[arg-type]

    with pytest.raises(ConflictError):
        service.book_tickets("usr-1", "evt-1", 3)
    assert store.events["evt-1"].seats_available == 2

    store.events["evt-1"] = _sample_event(now, seats=5)
    with pytest.raises(ValidationError):
        service.book_tickets("usr-1", "evt-1", 1)
    assert store.events["evt-1"].seats_available == 5


def test_add_seats_increments_and_validates_inputs() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    store = FakeBookingStore(_sample_event(now + timedelta(days=2), seats=5))
    service = BookingService(store, store, FakeClock(now))  # type: ignore[arg-type]

    updated = service.add_seats("evt-1", 15)
    assert updated.seats_available == 20

    with pytest.raises(ValidationError):
        service.add_seats("evt-1", 0)
    with pytest.raises(NotFoundError):
        service.add_seats("missing", 5)
