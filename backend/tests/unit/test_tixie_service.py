from datetime import UTC, datetime, timedelta
from decimal import Decimal

from app.application.tixie_service import TixieService
from app.domain.assistant_entities import AssistantActionType
from app.domain.entities import (
    BookingStatus,
    BookingWithEvent,
    Event,
    EventSearchFilter,
    User,
    UserRole,
)
from app.domain.pass_entities import AdminAnalytics


class _FakeClock:
    def __init__(self, now: datetime) -> None:
        self._now = now

    def now(self) -> datetime:
        return self._now


class _FakeEventRepo:
    def __init__(self, events: list[Event]) -> None:
        self._events = events

    def get_by_id(self, event_id: str) -> Event | None:
        return next((e for e in self._events if e.id == event_id), None)

    def get_by_code(self, event_code: str) -> Event | None:
        return next((e for e in self._events if e.event_code == event_code.upper()), None)

    def list_upcoming(self, now: datetime, limit: int, offset: int) -> list[Event]:
        items = [e for e in self._events if e.event_datetime > now]
        return sorted(items, key=lambda e: e.event_datetime)[offset : offset + limit]

    def search(self, filters: EventSearchFilter) -> list[Event]:
        return [e for e in self._events if e.event_datetime > datetime.now(UTC)]


class _FakeBookingRepo:
    def __init__(self, bookings: list[BookingWithEvent]) -> None:
        self._bookings = bookings

    def list_by_user(self, user_id: str) -> list[BookingWithEvent]:
        return [b for b in self._bookings if b.user_id == user_id]


class _FakeAdminRepo:
    def __init__(self) -> None:
        self.called = False

    def get_analytics(self, now: datetime) -> AdminAnalytics:
        self.called = True
        return AdminAnalytics(
            total_events=3, upcoming_events=2, total_bookings=5,
            confirmed_tickets_sold=12, gross_revenue=Decimal("1200.00"),
            total_seats_remaining=88, occupancy_rate=12.0,
            top_event_name="Global AI Craft Summit", top_event_tickets=8,
        )


def _make_service() -> tuple[TixieService, _FakeAdminRepo, User, User]:
    now = datetime(2026, 6, 1, 12, 0, tzinfo=UTC)
    events = [
        Event("e1", "CONF-2026", "Global AI Craft Summit", "Bengaluru", "conference",
              now + timedelta(days=3), Decimal("100.00"), 15),
        Event("e2", "CONC-2026", "Indie Rock Live", "Mumbai", "concert",
              now + timedelta(days=5), Decimal("45.00"), 3),
        Event("e3", "PAST-2026", "Old Meetup", "Delhi", "conference",
              now - timedelta(days=2), Decimal("20.00"), 10),
    ]
    bookings = [
        BookingWithEvent(
            id="b1", user_id="u1", event_id="e1", tickets=2, total_price=Decimal("200.00"),
            booked_at=now - timedelta(hours=2), status=BookingStatus.CONFIRMED,
            event_code="CONF-2026", event_name="Global AI Craft Summit",
            event_venue="Bengaluru", event_category="conference",
            event_datetime=now + timedelta(days=3),
        )
    ]
    admin_repo = _FakeAdminRepo()
    svc = TixieService(_FakeEventRepo(events), _FakeBookingRepo(bookings), admin_repo, _FakeClock(now))  # type: ignore[arg-type]
    user = User("u1", "Alice", "alice@example.com", "hash", UserRole.USER, now)
    admin = User("a1", "Admin", "admin@example.com", "hash", UserRole.ADMIN, now)
    return svc, admin_repo, user, admin


def test_discovery_excludes_past_and_cites_sources() -> None:
    svc, _, user, _ = _make_service()
    reply = svc.chat(user, "Show upcoming conference events", "en")
    assert "CONF-2026" in reply.sources
    assert "PAST-2026" not in reply.message
    assert "Global AI Craft Summit" in reply.message


def test_booking_proposal_returns_action_without_mutating_seats() -> None:
    svc, _, user, _ = _make_service()
    reply = svc.chat(user, "book 2 tickets for CONF-2026", "en")
    assert reply.action is not None
    assert reply.action.type == AssistantActionType.BOOK_TICKETS
    assert reply.action.payload["tickets"] == 2
    assert reply.action.payload["total_price"] == "200.00"

    oversell = svc.chat(user, "book 10 tickets for CONC-2026", "en")
    assert oversell.action is None
    assert "3" in oversell.message


def test_rbac_blocks_user_from_admin_analytics_and_allows_admin() -> None:
    svc, admin_repo, user, admin = _make_service()
    denied = svc.chat(user, "Show event analytics report", "en")
    assert admin_repo.called is False
    assert denied.action is None
    assert "admin" in denied.message.lower()

    allowed = svc.chat(admin, "Show event analytics report", "en")
    assert admin_repo.called is True
    assert "1200.00" in allowed.message
    assert allowed.action is not None
    assert allowed.action.type == AssistantActionType.NAVIGATE

    draft = svc.chat(admin, "create concert event Jazz Night at Pune", "en")
    assert draft.action is not None
    assert draft.action.type == AssistantActionType.PREFILL_EVENT
    assert draft.action.payload["category"] == "concert"
    assert draft.action.payload["venue"] == "Pune"


def test_script_detection_and_graceful_fallback() -> None:
    svc, _, user, _ = _make_service()
    hi_reply = svc.chat(user, "नमस्ते", "en")
    assert hi_reply.detected_lang == "hi"
    es_reply = svc.chat(user, "zzzxyyqqq", "es")
    assert es_reply.detected_lang == "es"
    assert len(es_reply.suggestions) >= 1
