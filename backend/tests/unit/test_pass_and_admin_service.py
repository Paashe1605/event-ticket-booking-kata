from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from app.adapters.security import PassTokenService
from app.application.admin_service import sanitize_csv_cell
from app.application.pass_service import PassService
from app.domain.entities import (
    Booking,
    BookingStatus,
    Event,
    User,
    UserRole,
    create_validated_event,
)
from app.domain.exceptions import ConflictError, ValidationError


class FakeClock:
    def now(self) -> datetime:
        return datetime(2026, 12, 11, 12, 0, tzinfo=UTC)


def test_event_media_urls_validated_and_trimmed() -> None:
    dt = datetime.now(UTC) + timedelta(days=5)
    ev = create_validated_event(
        "e1", "CONF-1", "Summit", "Hall", "conference", dt, Decimal(50), 10,
        banner_url="  https://cdn.example.com/banner.jpg  ",
        logo_url="   ",
    )
    assert ev.banner_url == "https://cdn.example.com/banner.jpg"
    assert ev.logo_url is None

    with pytest.raises(ValidationError):
        create_validated_event(
            "e2", "CONF-2", "Bad", "Hall", "conference", dt, Decimal(50), 10,
            banner_url="javascript:alert(1)",
        )


def test_pass_token_service_signs_and_rejects_tampered_tokens() -> None:
    signer = PassTokenService("test-secret-key-at-least-32-bytes!")
    token = signer.sign_pass("bkg-12345678", "evt-1", "usr-1", 2)

    claims = signer.verify_pass_token(token)
    assert claims is not None
    assert claims["booking_id"] == "bkg-12345678"
    assert signer.verify_pass_token(token + "tamper") is None


def test_pass_service_builds_pass_and_blocks_cancelled() -> None:
    now = FakeClock().now()
    user = User("usr-1", "Alice", "alice@example.com", "h", UserRole.USER, now)
    event = Event("evt-1", "CONF-1", "Summit", "Grand Arena", "conference", now + timedelta(days=1), Decimal(50), 10)
    confirmed = Booking("12345678-abcd", "usr-1", "evt-1", 2, Decimal(100), now, BookingStatus.CONFIRMED)
    cancelled = Booking("99999999-abcd", "usr-1", "evt-1", 1, Decimal(50), now, BookingStatus.CANCELLED)

    bookings = {confirmed.id: confirmed, cancelled.id: cancelled}
    user_repo = type("UR", (), {"get_by_id": lambda _, uid: user if uid == user.id else None})()
    event_repo = type("ER", (), {"get_by_id": lambda _, eid: event if eid == event.id else None})()
    booking_repo = type("BR", (), {"get_by_id": lambda _, bid: bookings.get(bid)})()
    svc = PassService(booking_repo, event_repo, user_repo, PassTokenService("test-secret-key-at-least-32-bytes!"))  # type: ignore[arg-type]

    ticket_pass = svc.get_booking_pass("usr-1", confirmed.id)
    assert ticket_pass.pass_code == "PASS-12345678"
    assert "google.com/maps/search/?api=1&query=Grand+Arena" in ticket_pass.maps_url

    with pytest.raises(ConflictError):
        svc.get_booking_pass("usr-1", cancelled.id)


def test_csv_formula_injection_is_neutralized() -> None:
    assert sanitize_csv_cell("=SUM(A1:A2)") == "'=SUM(A1:A2)"
    assert sanitize_csv_cell("+cmd|'/C calc'!A0") == "'+cmd|'/C calc'!A0"
    assert sanitize_csv_cell("-1+1") == "'-1+1"
    assert sanitize_csv_cell("@SUM(1,2)") == "'@SUM(1,2)"
    assert sanitize_csv_cell("Alice") == "Alice"
