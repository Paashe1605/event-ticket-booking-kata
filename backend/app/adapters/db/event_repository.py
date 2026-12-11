from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.adapters.db.models import EventModel
from app.domain.entities import Event
from app.domain.exceptions import ConflictError, NotFoundError


class SqlAlchemyEventRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_id(self, event_id: str) -> Event | None:
        model = self._session.get(EventModel, event_id)
        return model.to_domain() if model is not None else None

    def get_by_code(self, event_code: str) -> Event | None:
        stmt = select(EventModel).where(EventModel.event_code == event_code)
        model = self._session.scalar(stmt)
        return model.to_domain() if model is not None else None

    def add(self, event: Event) -> Event:
        model = EventModel(
            id=event.id,
            event_code=event.event_code,
            name=event.name,
            venue=event.venue,
            category=event.category,
            event_datetime=event.event_datetime,
            ticket_price=event.ticket_price,
            seats_available=event.seats_available,
        )
        self._session.add(model)
        return self._commit_model(model)

    def update(self, event: Event) -> Event:
        model = self._session.get(EventModel, event.id)
        if model is None:
            raise NotFoundError("Event not found")
        model.event_code = event.event_code
        model.name = event.name
        model.venue = event.venue
        model.category = event.category
        model.event_datetime = event.event_datetime
        model.ticket_price = event.ticket_price
        model.seats_available = event.seats_available
        return self._commit_model(model)

    def delete(self, event_id: str) -> bool:
        model = self._session.get(EventModel, event_id)
        if model is None:
            return False
        self._session.delete(model)
        self._session.commit()
        return True

    def _commit_model(self, model: EventModel) -> Event:
        try:
            self._session.commit()
        except IntegrityError as exc:
            self._session.rollback()
            raise ConflictError("Event code already exists") from exc
        self._session.refresh(model)
        return model.to_domain()
