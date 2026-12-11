from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal


@dataclass(frozen=True, slots=True)
class BookingPass:
    booking_id: str
    pass_token: str
    pass_code: str
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: str
    attendee_name: str
    attendee_email: str
    event_id: str
    event_code: str
    event_name: str
    event_venue: str
    event_category: str
    event_datetime: datetime
    maps_url: str
    banner_url: str | None = None
    logo_url: str | None = None


@dataclass(frozen=True, slots=True)
class PassVerificationResult:
    valid: bool
    reason: str
    booking_id: str | None = None
    status: str | None = None
    attendee_name: str | None = None
    event_code: str | None = None
    event_name: str | None = None
    tickets: int | None = None


@dataclass(frozen=True, slots=True)
class AdminAnalytics:
    total_events: int
    upcoming_events: int
    total_bookings: int
    confirmed_tickets_sold: int
    gross_revenue: Decimal
    total_seats_remaining: int
    occupancy_rate: float
    top_event_name: str | None = None
    top_event_tickets: int = 0


@dataclass(frozen=True, slots=True)
class AttendeeRecord:
    booking_id: str
    attendee_name: str
    attendee_email: str
    tickets: int
    total_price: Decimal
    status: str
    booked_at: datetime
