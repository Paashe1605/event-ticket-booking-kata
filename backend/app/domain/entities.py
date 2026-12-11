from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum

from app.domain.exceptions import ValidationError


class UserRole(StrEnum):
    USER = "USER"
    ADMIN = "ADMIN"


class BookingStatus(StrEnum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


@dataclass(frozen=True, slots=True)
class User:
    id: str
    name: str
    email: str
    password_hash: str
    role: UserRole
    created_at: datetime


@dataclass(frozen=True, slots=True)
class Event:
    id: str
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: Decimal
    seats_available: int


@dataclass(frozen=True, slots=True)
class Booking:
    id: str
    user_id: str
    event_id: str
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus


@dataclass(frozen=True, slots=True)
class BookingWithEvent:
    id: str
    user_id: str
    event_id: str
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus
    event_code: str
    event_name: str
    event_venue: str
    event_category: str
    event_datetime: datetime


def _require_text(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValidationError(f"{field_name} cannot be empty")
    return cleaned


def _normalize_utc(value: datetime, field_name: str = "event_datetime") -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValidationError(f"{field_name} must be timezone-aware")
    return value.astimezone(UTC)


def validate_pagination(limit: int, offset: int) -> None:
    if isinstance(limit, bool) or limit < 1 or limit > 100:
        raise ValidationError("limit must be between 1 and 100")
    if isinstance(offset, bool) or offset < 0:
        raise ValidationError("offset must be zero or greater")


def validate_positive_whole_int(value: int, field_name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ValidationError(f"{field_name} must be an integer of at least 1")
    return value


def calculate_booking_total(ticket_price: Decimal, tickets: int) -> Decimal:
    return (ticket_price * tickets).quantize(Decimal("0.01"))


def _validate_price_range(
    min_price: Decimal | None, max_price: Decimal | None
) -> None:
    if min_price is not None and (not min_price.is_finite() or min_price < Decimal(0)):
        raise ValidationError("min_price must be zero or greater")
    if max_price is not None and (not max_price.is_finite() or max_price < Decimal(0)):
        raise ValidationError("max_price must be zero or greater")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise ValidationError("min_price cannot exceed max_price")


@dataclass(frozen=True, slots=True)
class EventSearchFilter:
    name: str | None = None
    venue: str | None = None
    category: str | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    min_price: Decimal | None = None
    max_price: Decimal | None = None
    limit: int = 50
    offset: int = 0

    def __post_init__(self) -> None:
        for attr in ("name", "venue", "category"):
            val = getattr(self, attr)
            if val is not None:
                object.__setattr__(self, attr, val.strip() or None)
        if self.date_from is not None:
            object.__setattr__(self, "date_from", _normalize_utc(self.date_from, "date_from"))
        if self.date_to is not None:
            object.__setattr__(self, "date_to", _normalize_utc(self.date_to, "date_to"))
        if self.date_from is not None and self.date_to is not None and self.date_from > self.date_to:
            raise ValidationError("date_from cannot be after date_to")
        _validate_price_range(self.min_price, self.max_price)
        validate_pagination(self.limit, self.offset)


def create_validated_event(
    event_id: str,
    event_code: str,
    name: str,
    venue: str,
    category: str,
    event_datetime: datetime,
    ticket_price: Decimal,
    seats_available: int,
) -> Event:
    if not ticket_price.is_finite() or ticket_price < Decimal(0):
        raise ValidationError("ticket_price must be zero or greater")
    if isinstance(seats_available, bool) or seats_available < 0:
        raise ValidationError("seats_available must be zero or greater")
    return Event(
        id=event_id,
        event_code=_require_text(event_code, "event_code").upper(),
        name=_require_text(name, "name"),
        venue=_require_text(venue, "venue"),
        category=_require_text(category, "category"),
        event_datetime=_normalize_utc(event_datetime),
        ticket_price=ticket_price.quantize(Decimal("0.01")),
        seats_available=seats_available,
    )
