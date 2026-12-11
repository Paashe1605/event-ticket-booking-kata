import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import Update, select, update
from sqlalchemy.orm import Session

from app.adapters.db.models import BookingModel, EventModel, _ensure_utc
from app.domain.entities import Booking, BookingStatus, BookingWithEvent, Event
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

    def get_by_id(self, booking_id: str) -> Booking | None:
        model = self._session.get(BookingModel, booking_id)
        return model.to_domain() if model is not None else None

    def list_by_user(self, user_id: str) -> list[BookingWithEvent]:
        stmt = (
            select(BookingModel, EventModel)
            .join(EventModel, BookingModel.event_id == EventModel.id)
            .where(BookingModel.user_id == user_id)
            .order_by(BookingModel.booked_at.desc(), BookingModel.id.desc())
        )
        rows = self._session.execute(stmt).all()
        return [
            BookingWithEvent(
                id=b.id,
                user_id=b.user_id,
                event_id=b.event_id,
                tickets=b.tickets,
                total_price=Decimal(b.total_price).quantize(Decimal("0.01")),
                booked_at=_ensure_utc(b.booked_at),
                status=BookingStatus(b.status),
                event_code=e.event_code,
                event_name=e.name,
                event_venue=e.venue,
                event_category=e.category,
                event_datetime=_ensure_utc(e.event_datetime),
                banner_url=e.banner_url,
                logo_url=e.logo_url,
            )
            for b, e in rows
        ]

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

    def cancel_booking(
        self, booking_id: str, event_id: str, tickets: int
    ) -> Booking:
        cancel_stmt = (
            update(BookingModel)
            .where(
                BookingModel.id == booking_id,
                BookingModel.status == BookingStatus.CONFIRMED.value,
            )
            .values(status=BookingStatus.CANCELLED.value)
        )
        self._apply_atomic_update(
            cancel_stmt, ConflictError("Booking is already cancelled")
        )
        restore_stmt = (
            update(EventModel)
            .where(EventModel.id == event_id)
            .values(seats_available=EventModel.seats_available + tickets)
        )
        self._session.execute(restore_stmt)
        self._session.commit()
        model = self._session.get(BookingModel, booking_id)
        if model is None:
            raise NotFoundError("Booking not found")
        return model.to_domain()
