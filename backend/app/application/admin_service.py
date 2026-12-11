import csv
import io

from app.application.ports import AdminRepository, Clock, EventRepository
from app.domain.exceptions import NotFoundError
from app.domain.pass_entities import AdminAnalytics


def sanitize_csv_cell(value: object) -> str:
    text = str(value)
    return f"'{text}" if text.startswith(("=", "+", "-", "@")) else text


class AdminService:
    def __init__(
        self,
        event_repo: EventRepository,
        admin_repo: AdminRepository,
        clock: Clock,
    ) -> None:
        self._event_repo = event_repo
        self._admin_repo = admin_repo
        self._clock = clock

    def get_analytics(self) -> AdminAnalytics:
        return self._admin_repo.get_analytics(self._clock.now())

    def export_event_attendees_csv(self, event_id: str) -> tuple[str, str]:
        event = self._event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        rows = self._admin_repo.list_event_attendees(event_id)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            "booking_id", "attendee_name", "attendee_email",
            "tickets", "total_price", "status", "booked_at",
        ])
        for row in rows:
            writer.writerow([
                sanitize_csv_cell(row.booking_id),
                sanitize_csv_cell(row.attendee_name),
                sanitize_csv_cell(row.attendee_email),
                row.tickets,
                f"{row.total_price:.2f}",
                sanitize_csv_cell(row.status),
                row.booked_at.isoformat(),
            ])
        return event.event_code, buf.getvalue()
