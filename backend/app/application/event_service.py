import uuid
from datetime import datetime
from decimal import Decimal

from app.application.ports import EventRepository
from app.domain.entities import Event, create_validated_event
from app.domain.exceptions import ConflictError, NotFoundError


class EventService:
    def __init__(self, event_repo: EventRepository) -> None:
        self._event_repo = event_repo

    def create_event(
        self,
        event_code: str,
        name: str,
        venue: str,
        category: str,
        event_datetime: datetime,
        ticket_price: Decimal,
        seats_available: int,
    ) -> Event:
        event = create_validated_event(
            str(uuid.uuid4()),
            event_code,
            name,
            venue,
            category,
            event_datetime,
            ticket_price,
            seats_available,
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
    ) -> Event:
        if self._event_repo.get_by_id(event_id) is None:
            raise NotFoundError("Event not found")
        updated = create_validated_event(
            event_id,
            event_code,
            name,
            venue,
            category,
            event_datetime,
            ticket_price,
            seats_available,
        )
        owner = self._event_repo.get_by_code(updated.event_code)
        if owner is not None and owner.id != event_id:
            raise ConflictError("Event code already exists")
        return self._event_repo.update(updated)

    def delete_event(self, event_id: str) -> None:
        if not self._event_repo.delete(event_id):
            raise NotFoundError("Event not found")
