import uuid
from datetime import UTC, datetime
from decimal import Decimal

from app.application.ports import Clock, EventRepository
from app.domain.entities import (
    Event,
    EventSearchFilter,
    create_validated_event,
    validate_pagination,
)
from app.domain.exceptions import ConflictError, NotFoundError


class _UtcClock:
    def now(self) -> datetime:
        return datetime.now(UTC)


class EventService:
    def __init__(
        self, event_repo: EventRepository, clock: Clock | None = None
    ) -> None:
        self._event_repo = event_repo
        self._clock = clock or _UtcClock()

    def create_event(
        self,
        event_code: str,
        name: str,
        venue: str,
        category: str,
        event_datetime: datetime,
        ticket_price: Decimal,
        seats_available: int,
        banner_url: str | None = None,
        logo_url: str | None = None,
    ) -> Event:
        event = create_validated_event(
            str(uuid.uuid4()), event_code, name, venue, category,
            event_datetime, ticket_price, seats_available, banner_url, logo_url,
        )
        if self._event_repo.get_by_code(event.event_code) is not None:
            raise ConflictError("Event code already exists")
        return self._event_repo.add(event)

    def update_event(
        self,
        event_id: str,
        event_code: str,
        name: str,
        venue: str,
        category: str,
        event_datetime: datetime,
        ticket_price: Decimal,
        seats_available: int,
        banner_url: str | None = None,
        logo_url: str | None = None,
    ) -> Event:
        if self._event_repo.get_by_id(event_id) is None:
            raise NotFoundError("Event not found")
        updated = create_validated_event(
            event_id, event_code, name, venue, category,
            event_datetime, ticket_price, seats_available, banner_url, logo_url,
        )
        owner = self._event_repo.get_by_code(updated.event_code)
        if owner is not None and owner.id != event_id:
            raise ConflictError("Event code already exists")
        return self._event_repo.update(updated)

    def delete_event(self, event_id: str) -> None:
        if not self._event_repo.delete(event_id):
            raise NotFoundError("Event not found")

    def list_upcoming_events(self, limit: int = 50, offset: int = 0) -> list[Event]:
        validate_pagination(limit, offset)
        return self._event_repo.list_upcoming(self._clock.now(), limit, offset)

    def search_events(self, filters: EventSearchFilter) -> list[Event]:
        return self._event_repo.search(filters)
