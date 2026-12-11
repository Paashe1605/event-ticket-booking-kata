from datetime import UTC, datetime
from decimal import Decimal

from app.domain.exceptions import ValidationError


def require_text(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValidationError(f"{field_name} cannot be empty")
    return cleaned


def normalize_utc(value: datetime, field_name: str = "event_datetime") -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValidationError(f"{field_name} must be timezone-aware")
    return value.astimezone(UTC)


def validate_optional_url(url: str | None, field_name: str) -> str | None:
    if url is None:
        return None
    cleaned = url.strip()
    if not cleaned:
        return None
    if len(cleaned) > 500:
        raise ValidationError(f"{field_name} must be 500 characters or fewer")
    if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
        raise ValidationError(f"{field_name} must start with http:// or https://")
    return cleaned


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


def validate_price_range(
    min_price: Decimal | None, max_price: Decimal | None
) -> None:
    if min_price is not None and (not min_price.is_finite() or min_price < Decimal(0)):
        raise ValidationError("min_price must be zero or greater")
    if max_price is not None and (not max_price.is_finite() or max_price < Decimal(0)):
        raise ValidationError("max_price must be zero or greater")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise ValidationError("min_price cannot exceed max_price")
