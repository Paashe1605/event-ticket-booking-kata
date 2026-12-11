from datetime import datetime

from sqlalchemy import Select, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.adapters.db.models import EventModel
from app.domain.entities import Event, EventSearchFilter
from app.domain.exceptions import ConflictError, NotFoundError


def _apply_search_filters(
    stmt: Select[tuple[EventModel]], filters: EventSearchFilter
) -> Select[tuple[EventModel]]:
    if filters.name:
        stmt = stmt.where(EventModel.name.ilike(f"%{filters.name}%"))
    if filters.venue:
        stmt = stmt.where(EventModel.venue.ilike(f"%{filters.venue}%"))
    if filters.category:
        stmt = stmt.where(
            func.lower(EventModel.category) == filters.category.lower()
        )
    if filters.date_from is not None:
        stmt = stmt.where(EventModel.event_datetime >= filters.date_from)
    if filters.date_to is not None:
        stmt = stmt.where(EventModel.event_datetime <= filters.date_to)
    if filters.min_price is not None:
        stmt = stmt.where(EventModel.ticket_price >= filters.min_price)
    if filters.max_price is not None:
        stmt = stmt.where(EventModel.ticket_price <= filters.max_price)
    return stmt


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
            banner_url=event.banner_url,
            logo_url=event.logo_url,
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
        model.banner_url = event.banner_url
        model.logo_url = event.logo_url
        return self._commit_model(model)

    def delete(self, event_id: str) -> bool:
        model = self._session.get(EventModel, event_id)
        if model is None:
            return False
        self._session.delete(model)
        try:
            self._session.commit()
        except IntegrityError as exc:
            self._session.rollback()
            raise ConflictError("Cannot delete an event with existing bookings") from exc
        return True

    def list_upcoming(
        self, now: datetime, limit: int, offset: int
    ) -> list[Event]:
        stmt = (
            select(EventModel)
            .where(EventModel.event_datetime > now)
            .order_by(EventModel.event_datetime.asc(), EventModel.id.asc())
            .offset(offset)
            .limit(limit)
        )
        return [model.to_domain() for model in self._session.scalars(stmt)]

    def search(self, filters: EventSearchFilter) -> list[Event]:
        stmt = _apply_search_filters(select(EventModel), filters)
        stmt = (
            stmt.order_by(EventModel.event_datetime.asc(), EventModel.id.asc())
            .offset(filters.offset)
            .limit(filters.limit)
        )
        return [model.to_domain() for model in self._session.scalars(stmt)]

    def _commit_model(self, model: EventModel) -> Event:
        try:
            self._session.commit()
        except IntegrityError as exc:
            self._session.rollback()
            raise ConflictError("Event code already exists") from exc
        self._session.refresh(model)
        return model.to_domain()
