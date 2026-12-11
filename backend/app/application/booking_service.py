from app.application.ports import BookingRepository, Clock, EventRepository
from app.domain.entities import (
    Booking,
    Event,
    calculate_booking_total,
    validate_positive_whole_int,
)
from app.domain.exceptions import ConflictError, NotFoundError, ValidationError


class BookingService:
    def __init__(
        self,
        event_repo: EventRepository,
        booking_repo: BookingRepository,
        clock: Clock,
    ) -> None:
        self._event_repo = event_repo
        self._booking_repo = booking_repo
        self._clock = clock

    def book_tickets(self, user_id: str, event_id: str, tickets: int) -> Booking:
        valid_tickets = validate_positive_whole_int(tickets, "tickets")
        event = self._event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        now = self._clock.now()
        if event.event_datetime <= now:
            raise ValidationError(
                "Cannot book tickets for a past or already started event"
            )
        if valid_tickets > event.seats_available:
            raise ConflictError("Not enough seats available")
        total_price = calculate_booking_total(event.ticket_price, valid_tickets)
        return self._booking_repo.book_tickets(
            user_id, event_id, valid_tickets, total_price, now
        )

    def add_seats(self, event_id: str, seats: int) -> Event:
        valid_seats = validate_positive_whole_int(seats, "seats")
        return self._booking_repo.add_seats(event_id, valid_seats)
