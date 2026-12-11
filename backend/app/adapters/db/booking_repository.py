import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import Update, update
from sqlalchemy.orm import Session

from app.adapters.db.models import BookingModel, EventModel
from app.domain.entities import Booking, BookingStatus, Event
from app.domain.exceptions import ConflictError, DomainError, NotFoundError


class SqlAlchemyBookingRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def _apply_atomic_update(self, stmt: Update, error: DomainError) -> None:
        # Release any prior read transaction so SQLite does not deadlock on write upgrade.
        if self._session.in_transaction():
            self._session.rollback()
        result = self._session.execute(stmt)
        if result.rowcount != 1:  # type: ignore[union-attr]
            self._session.rollback()
            raise error

    def book_tickets(
        self,
        user_id: str,
        event_id: str,
        tickets: int,
        total_price: Decimal,
        booked_at: datetime,
    ) -> Booking:
        stmt = (
            update(EventModel)
            .where(EventModel.id == event_id, EventModel.seats_available >= tickets)
            .values(seats_available=EventModel.seats_available - tickets)
        )
        self._apply_atomic_update(stmt, ConflictError("Not enough seats available"))
        booking = BookingModel(
            id=str(uuid.uuid4()),
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price=total_price,
            booked_at=booked_at,
            status=BookingStatus.CONFIRMED.value,
        )
        self._session.add(booking)
        self._session.commit()
        self._session.refresh(booking)
        return booking.to_domain()

    def add_seats(self, event_id: str, seats: int) -> Event:
        stmt = (
            update(EventModel)
            .where(EventModel.id == event_id)
            .values(seats_available=EventModel.seats_available + seats)
        )
        self._apply_atomic_update(stmt, NotFoundError("Event not found"))
        self._session.commit()
        model = self._session.get(EventModel, event_id)
        if model is None:
            raise NotFoundError("Event not found")
        return model.to_domain()
