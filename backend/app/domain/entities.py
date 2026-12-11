from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum

from app.domain.exceptions import ValidationError


class UserRole(StrEnum):
    USER = "USER"
    ADMIN = "ADMIN"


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


def _require_text(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValidationError(f"{field_name} cannot be empty")
    return cleaned


def _normalize_utc(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValidationError("event_datetime must be timezone-aware")
    return value.astimezone(UTC)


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
    if not ticket_price.is_finite() or ticket_price < Decimal("0"):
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
