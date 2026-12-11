from decimal import Decimal

from app.application.ports import (
    AdminRepository,
    BookingRepository,
    Clock,
    EventRepository,
)
from app.application.tixie_intent import (
    detect_language,
    extract_category,
    extract_event_draft,
    extract_max_price,
    extract_ticket_count,
)
from app.domain.assistant_entities import (
    AssistantAction,
    AssistantActionType,
    AssistantReply,
)
from app.domain.entities import Event, User, UserRole

_USER_SUGGESTIONS = ["Show upcoming events", "My bookings", "How do I download my pass?"]
_ADMIN_SUGGESTIONS = [
    "Event analytics report",
    "Create conference event Tech Summit at Pune",
    "Show upcoming events",
]


class TixieService:
    def __init__(
        self,
        event_repo: EventRepository,
        booking_repo: BookingRepository,
        admin_repo: AdminRepository,
        clock: Clock,
    ) -> None:
        self._events = event_repo
        self._bookings = booking_repo
        self._admin = admin_repo
        self._clock = clock

    def chat(self, user: User, message: str, lang_hint: str = "en") -> AssistantReply:
        text = (message or "").strip()
        lang = detect_language(text, lang_hint)
        lower = text.lower()
        sugs = _ADMIN_SUGGESTIONS if user.role == UserRole.ADMIN else _USER_SUGGESTIONS
        if any(k in lower for k in ("analytic", "revenue", "report", "occupancy", "kpi")):
            return self._handle_analytics(user, lang, sugs)
        if any(k in lower for k in ("create ", "draft ", "new event", "add event")):
            return self._handle_draft_event(user, text, lang, sugs)
        if any(k in lower for k in ("book", "reserve", "buy")) and "booking" not in lower:
            return self._handle_booking_proposal(text, lang, sugs)
        if any(k in lower for k in ("my booking", "bookings", "pass", "qr", "cancel")):
            return self._handle_bookings_help(user, lang, sugs)
        if any(k in lower for k in ("event", "upcoming", "show", "find", "concert", "conference", "sports", "theatre", "under", "below")):
            return self._handle_discovery(text, lang, sugs)
        return AssistantReply(
            message="I'm Tixie, your live EventPass concierge. I can search upcoming events, prepare bookings, summarize passes, and assist Admins.",
            detected_lang=lang, suggestions=sugs, sources=["Live DB"],
        )

    def _handle_analytics(self, user: User, lang: str, sugs: list[str]) -> AssistantReply:
        if user.role != UserRole.ADMIN:
            return AssistantReply(
                message="Analytics reports are restricted to Admin accounts.",
                detected_lang=lang, suggestions=sugs, sources=["RBAC Guard"],
            )
        kpis = self._admin.get_analytics(self._clock.now())
        msg = (
            f"Live KPIs: {kpis.upcoming_events}/{kpis.total_events} upcoming events, "
            f"{kpis.confirmed_tickets_sold} tickets sold, gross revenue ${kpis.gross_revenue:.2f}, "
            f"occupancy {kpis.occupancy_rate:.1f}%."
        )
        return AssistantReply(
            message=msg, detected_lang=lang, suggestions=sugs, sources=["Admin Analytics"],
            action=AssistantAction(AssistantActionType.NAVIGATE, "Open Admin Console", {"tab": "admin"}),
        )

    def _handle_draft_event(self, user: User, text: str, lang: str, sugs: list[str]) -> AssistantReply:
        if user.role != UserRole.ADMIN:
            return AssistantReply(
                message="Creating or drafting events requires Admin access.",
                detected_lang=lang, suggestions=sugs, sources=["RBAC Guard"],
            )
        draft = extract_event_draft(text, self._clock.now().year)
        return AssistantReply(
            message=f"Prepared a draft for {draft['name']} ({draft['event_code']}) at {draft['venue']}. Review and save in the Event Form.",
            detected_lang=lang, suggestions=sugs, sources=["Admin Draft"],
            action=AssistantAction(AssistantActionType.PREFILL_EVENT, "Open Event Form", draft),
        )

    def _match_upcoming_event(self, text: str) -> Event | None:
        upcoming = self._events.list_upcoming(self._clock.now(), 50, 0)
        lower = text.lower()
        return next((e for e in upcoming if e.event_code.lower() in lower or e.name.lower() in lower), None)

    def _handle_booking_proposal(self, text: str, lang: str, sugs: list[str]) -> AssistantReply:
        event = self._match_upcoming_event(text)
        if not event:
            return AssistantReply(
                message="Please include an upcoming event code or exact event name so I can prepare your booking.",
                detected_lang=lang, suggestions=sugs, sources=["Live DB"],
            )
        tickets = extract_ticket_count(text)
        if event.seats_available < tickets:
            return AssistantReply(
                message=f"{event.name} ({event.event_code}) only has {event.seats_available} seats remaining, so {tickets} cannot be booked.",
                detected_lang=lang, suggestions=sugs, sources=[event.event_code],
            )
        total = (event.ticket_price * tickets).quantize(Decimal("0.01"))
        payload = {
            "event_id": event.id, "event_code": event.event_code, "event_name": event.name,
            "tickets": tickets, "unit_price": f"{event.ticket_price:.2f}", "total_price": f"{total:.2f}",
        }
        return AssistantReply(
            message=f"Ready to book {tickets} ticket(s) for {event.name} ({event.event_code}) — Total ${total:.2f}. Confirm below to lock your seats.",
            detected_lang=lang, suggestions=sugs, sources=[event.event_code],
            action=AssistantAction(AssistantActionType.BOOK_TICKETS, "Confirm Booking", payload),
        )

    def _handle_bookings_help(self, user: User, lang: str, sugs: list[str]) -> AssistantReply:
        items = self._bookings.list_by_user(user.id)
        confirmed = sum(1 for b in items if b.status.value == "confirmed")
        return AssistantReply(
            message=f"You have {len(items)} booking(s) ({confirmed} confirmed). Open My Bookings to view QR passes, download PDFs, or cancel before start time.",
            detected_lang=lang, suggestions=sugs, sources=["My Bookings"],
            action=AssistantAction(AssistantActionType.NAVIGATE, "Open My Bookings", {"tab": "bookings"}),
        )

    def _handle_discovery(self, text: str, lang: str, sugs: list[str]) -> AssistantReply:
        upcoming = self._events.list_upcoming(self._clock.now(), 50, 0)
        cat, max_price = extract_category(text), extract_max_price(text)
        filtered = [e for e in upcoming if (not cat or e.category.lower() == cat) and (max_price is None or e.ticket_price <= max_price)][:5]
        if not filtered:
            return AssistantReply(message="No upcoming events match those criteria right now.", detected_lang=lang, suggestions=sugs, sources=["Live DB"])
        lines = [f"{e.name} [{e.event_code}] — {e.venue}, ${e.ticket_price:.2f} ({e.seats_available} seats)" for e in filtered]
        return AssistantReply(message="Upcoming events: " + " | ".join(lines), detected_lang=lang, suggestions=sugs, sources=[e.event_code for e in filtered])
