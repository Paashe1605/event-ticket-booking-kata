from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from app.application.event_service import EventService
from app.domain.entities import Event, EventSearchFilter
from app.domain.exceptions import ValidationError


class FakeClock:
    def __init__(self, current: datetime) -> None:
        self._current = current

    def now(self) -> datetime:
        return self._current


class FakeSearchEventRepository:
    def __init__(self, events: list[Event] | None = None) -> None:
        self._events = list(events or [])
        self.last_filter: EventSearchFilter | None = None

    def get_by_id(self, event_id: str) -> Event | None:
        return next((e for e in self._events if e.id == event_id), None)

    def get_by_code(self, event_code: str) -> Event | None:
        return next((e for e in self._events if e.event_code == event_code), None)

    def add(self, event: Event) -> Event:
        self._events.append(event)
        return event

    def update(self, event: Event) -> Event:
        return event

    def delete(self, event_id: str) -> bool:
        return False

    def list_upcoming(self, now: datetime, limit: int, offset: int) -> list[Event]:
        upcoming = [e for e in self._events if e.event_datetime > now]
        upcoming.sort(key=lambda e: (e.event_datetime, e.id))
        return upcoming[offset : offset + limit]

    def search(self, filters: EventSearchFilter) -> list[Event]:
        self.last_filter = filters
        return []


def _make_event(event_id: str, dt: datetime) -> Event:
    return Event(
        id=event_id,
        event_code=f"CODE-{event_id}",
        name=f"Event {event_id}",
        venue="Hall",
        category="conference",
        event_datetime=dt,
        ticket_price=Decimal("25.00"),
        seats_available=50,
    )


def test_list_upcoming_excludes_past_and_exact_now_and_sorts_ascending() -> None:
    now = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
    events = [
        _make_event("later", now + timedelta(days=3)),
        _make_event("past", now - timedelta(minutes=1)),
        _make_event("exact", now),
        _make_event("soon", now + timedelta(hours=2)),
    ]
    service = EventService(FakeSearchEventRepository(events), clock=FakeClock(now))

    result = service.list_upcoming_events()

    assert [e.id for e in result] == ["soon", "later"]


@pytest.mark.parametrize(
    "kwargs",
    [
        {"min_price": Decimal("-1")},
        {"max_price": Decimal("-0.01")},
        {"min_price": Decimal(50), "max_price": Decimal(20)},
        {
            "date_from": datetime(2026, 12, 20, tzinfo=UTC),
            "date_to": datetime(2026, 12, 10, tzinfo=UTC),
        },
        {"date_from": datetime(2026, 12, 20, 10, 0)},
        {"limit": 0},
        {"limit": 101},
        {"offset": -1},
    ],
)
def test_search_filter_rejects_invalid_bounds_and_naive_dates(
    kwargs: dict[str, object],
) -> None:
    with pytest.raises(ValidationError):
        EventSearchFilter(**kwargs)  # type: ignore[arg-type]
