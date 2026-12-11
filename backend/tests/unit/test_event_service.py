from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from app.application.event_service import EventService
from app.domain.entities import Event
from app.domain.exceptions import ConflictError, NotFoundError, ValidationError


class FakeEventRepository:
    def __init__(self) -> None:
        self._events: dict[str, Event] = {}

    def get_by_id(self, event_id: str) -> Event | None:
        return self._events.get(event_id)

    def get_by_code(self, event_code: str) -> Event | None:
        return next(
            (e for e in self._events.values() if e.event_code == event_code), None
        )

    def add(self, event: Event) -> Event:
        self._events[event.id] = event
        return event

    def update(self, event: Event) -> Event:
        self._events[event.id] = event
        return event

    def delete(self, event_id: str) -> bool:
        return self._events.pop(event_id, None) is not None


def _future_dt() -> datetime:
    return datetime.now(UTC) + timedelta(days=7)


def _create_sample(service: EventService, code: str = "  conf-2026 ") -> Event:
    return service.create_event(
        event_code=code,
        name="  Tech Summit  ",
        venue="  Main Hall  ",
        category="  conference  ",
        event_datetime=_future_dt(),
        ticket_price=Decimal("49.9"),
        seats_available=100,
    )


def test_create_event_normalizes_code_and_quantizes_price() -> None:
    service = EventService(FakeEventRepository())

    event = _create_sample(service)

    assert event.event_code == "CONF-2026"
    assert event.name == "Tech Summit"
    assert event.venue == "Main Hall"
    assert event.category == "conference"
    assert event.ticket_price == Decimal("49.90")
    assert event.seats_available == 100


def test_create_event_rejects_duplicate_code_case_insensitively() -> None:
    service = EventService(FakeEventRepository())
    _create_sample(service, code="CONF-2026")

    with pytest.raises(ConflictError):
        _create_sample(service, code="  conf-2026 ")


@pytest.mark.parametrize(
    ("price", "seats", "dt"),
    [
        (Decimal("-0.01"), 10, _future_dt()),
        (Decimal("10.00"), -1, _future_dt()),
        (Decimal("10.00"), 10, datetime(2026, 12, 20, 18, 0)),
    ],
)
def test_create_event_rejects_invalid_price_seats_or_naive_datetime(
    price: Decimal, seats: int, dt: datetime
) -> None:
    service = EventService(FakeEventRepository())

    with pytest.raises(ValidationError):
        service.create_event(
            event_code="CONF-2026",
            name="Tech Summit",
            venue="Main Hall",
            category="conference",
            event_datetime=dt,
            ticket_price=price,
            seats_available=seats,
        )


def test_update_event_allows_same_code_and_rejects_collision() -> None:
    service = EventService(FakeEventRepository())
    first = _create_sample(service, code="CONF-01")
    _create_sample(service, code="CONF-02")

    updated = service.update_event(
        event_id=first.id,
        event_code=" conf-01 ",
        name="Updated Summit",
        venue="Hall B",
        category="conference",
        event_datetime=_future_dt(),
        ticket_price=Decimal("75"),
        seats_available=50,
    )
    assert updated.event_code == "CONF-01"
    assert updated.name == "Updated Summit"
    assert updated.ticket_price == Decimal("75.00")

    with pytest.raises(ConflictError):
        service.update_event(
            event_id=first.id,
            event_code="conf-02",
            name="Updated Summit",
            venue="Hall B",
            category="conference",
            event_datetime=_future_dt(),
            ticket_price=Decimal("75"),
            seats_available=50,
        )


def test_update_and_delete_missing_event_raise_not_found() -> None:
    service = EventService(FakeEventRepository())

    with pytest.raises(NotFoundError):
        service.update_event(
            event_id="missing",
            event_code="CONF-99",
            name="Ghost",
            venue="Nowhere",
            category="conference",
            event_datetime=_future_dt(),
            ticket_price=Decimal("10"),
            seats_available=10,
        )
    with pytest.raises(NotFoundError):
        service.delete_event("missing")
