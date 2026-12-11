from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from enum import StrEnum

from app.domain.exceptions import ValidationError
from app.domain.validators import (
    calculate_booking_total,
    normalize_utc,
    require_text,
    validate_optional_url,
    validate_pagination,
    validate_positive_whole_int,
    validate_price_range,
)

__all__ = [
    "Booking", "BookingStatus", "BookingWithEvent", "Event", "EventSearchFilter",
    "User", "UserRole", "calculate_booking_total", "create_validated_event",
    "validate_pagination", "validate_positive_whole_int",
]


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
    banner_url: str | None = None
    logo_url: str | None = None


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
    banner_url: str | None = None
    logo_url: str | None = None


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
            object.__setattr__(self, "date_from", normalize_utc(self.date_from, "date_from"))
        if self.date_to is not None:
            object.__setattr__(self, "date_to", normalize_utc(self.date_to, "date_to"))
        if self.date_from is not None and self.date_to is not None and self.date_from > self.date_to:
            raise ValidationError("date_from cannot be after date_to")
        validate_price_range(self.min_price, self.max_price)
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
    banner_url: str | None = None,
    logo_url: str | None = None,
) -> Event:
    if not ticket_price.is_finite() or ticket_price < Decimal(0):
        raise ValidationError("ticket_price must be zero or greater")
    if isinstance(seats_available, bool) or seats_available < 0:
        raise ValidationError("seats_available must be zero or greater")
    return Event(
        id=event_id,
        event_code=require_text(event_code, "event_code").upper(),
        name=require_text(name, "name"),
        venue=require_text(venue, "venue"),
        category=require_text(category, "category"),
        event_datetime=normalize_utc(event_datetime),
        ticket_price=ticket_price.quantize(Decimal("0.01")),
        seats_available=seats_available,
        banner_url=validate_optional_url(banner_url, "banner_url"),
        logo_url=validate_optional_url(logo_url, "logo_url"),
    )
