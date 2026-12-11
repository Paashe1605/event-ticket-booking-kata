from datetime import datetime
from decimal import Decimal
from typing import Protocol

from app.domain.entities import (
    Booking,
    BookingWithEvent,
    Event,
    EventSearchFilter,
    User,
    UserRole,
)


class Clock(Protocol):
    def now(self) -> datetime: ...


class UserRepository(Protocol):
    def get_by_email(self, email: str) -> User | None: ...

    def get_by_id(self, user_id: str) -> User | None: ...

    def add(self, user: User) -> User: ...


class EventRepository(Protocol):
    def get_by_id(self, event_id: str) -> Event | None: ...

    def get_by_code(self, event_code: str) -> Event | None: ...

    def add(self, event: Event) -> Event: ...

    def update(self, event: Event) -> Event: ...

    def delete(self, event_id: str) -> bool: ...

    def list_upcoming(
        self, now: datetime, limit: int, offset: int
    ) -> list[Event]: ...

    def search(self, filters: EventSearchFilter) -> list[Event]: ...


class BookingRepository(Protocol):
    def get_by_id(self, booking_id: str) -> Booking | None: ...

    def list_by_user(self, user_id: str) -> list[BookingWithEvent]: ...

    def book_tickets(
        self,
        user_id: str,
        event_id: str,
        tickets: int,
        total_price: Decimal,
        booked_at: datetime,
    ) -> Booking: ...

    def add_seats(self, event_id: str, seats: int) -> Event: ...

    def cancel_booking(
        self, booking_id: str, event_id: str, tickets: int
    ) -> Booking: ...


class PasswordHasher(Protocol):
    def hash(self, plain_password: str) -> str: ...

    def verify(self, plain_password: str, hashed_password: str) -> bool: ...


class TokenService(Protocol):
    def create_access_token(self, user_id: str, role: UserRole) -> str: ...

    def decode_access_token(self, token: str) -> dict[str, str]: ...
