from datetime import datetime
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.adapters.db.models import BookingModel, EventModel, UserModel, _ensure_utc
from app.domain.entities import BookingStatus
from app.domain.pass_entities import AdminAnalytics, AttendeeRecord


class SqlAlchemyAdminRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_analytics(self, now: datetime) -> AdminAnalytics:
        total_events = self._session.scalar(select(func.count(EventModel.id))) or 0
        upcoming_events = (
            self._session.scalar(
                select(func.count(EventModel.id)).where(EventModel.event_datetime > now)
            )
            or 0
        )
        total_bookings = self._session.scalar(select(func.count(BookingModel.id))) or 0
        seats_rem = (
            self._session.scalar(select(func.coalesce(func.sum(EventModel.seats_available), 0)))
            or 0
        )
        sold, rev = self._session.execute(
            select(
                func.coalesce(func.sum(BookingModel.tickets), 0),
                func.coalesce(func.sum(BookingModel.total_price), 0),
            ).where(BookingModel.status == BookingStatus.CONFIRMED.value)
        ).one()
        sold_int = int(sold or 0)
        denom = sold_int + int(seats_rem)
        occupancy = round((sold_int / denom) * 100, 1) if denom > 0 else 0.0
        top = self._session.execute(
            select(EventModel.name, func.sum(BookingModel.tickets).label("qty"))
            .join(EventModel, BookingModel.event_id == EventModel.id)
            .where(BookingModel.status == BookingStatus.CONFIRMED.value)
            .group_by(EventModel.id, EventModel.name)
            .order_by(func.sum(BookingModel.tickets).desc())
            .limit(1)
        ).first()
        return AdminAnalytics(
            total_events=int(total_events),
            upcoming_events=int(upcoming_events),
            total_bookings=int(total_bookings),
            confirmed_tickets_sold=sold_int,
            gross_revenue=Decimal(rev or 0).quantize(Decimal("0.01")),
            total_seats_remaining=int(seats_rem),
            occupancy_rate=occupancy,
            top_event_name=top[0] if top else None,
            top_event_tickets=int(top[1]) if top else 0,
        )

    def list_event_attendees(self, event_id: str) -> list[AttendeeRecord]:
        stmt = (
            select(BookingModel, UserModel)
            .join(UserModel, BookingModel.user_id == UserModel.id)
            .where(BookingModel.event_id == event_id)
            .order_by(BookingModel.booked_at.desc(), BookingModel.id.desc())
        )
        return [
            AttendeeRecord(
                booking_id=b.id,
                attendee_name=u.name,
                attendee_email=u.email,
                tickets=b.tickets,
                total_price=Decimal(b.total_price).quantize(Decimal("0.01")),
                status=b.status,
                booked_at=_ensure_utc(b.booked_at),
            )
            for b, u in self._session.execute(stmt).all()
        ]
