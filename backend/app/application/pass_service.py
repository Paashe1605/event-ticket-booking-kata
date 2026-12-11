from urllib.parse import quote_plus

from app.application.ports import (
    BookingRepository,
    EventRepository,
    PassSigner,
    UserRepository,
)
from app.domain.entities import BookingStatus
from app.domain.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.domain.pass_entities import BookingPass, PassVerificationResult


class PassService:
    def __init__(
        self,
        booking_repo: BookingRepository,
        event_repo: EventRepository,
        user_repo: UserRepository,
        pass_signer: PassSigner,
    ) -> None:
        self._booking_repo = booking_repo
        self._event_repo = event_repo
        self._user_repo = user_repo
        self._pass_signer = pass_signer

    def get_booking_pass(self, user_id: str, booking_id: str) -> BookingPass:
        booking = self._booking_repo.get_by_id(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.user_id != user_id:
            raise AuthorizationError("You can only view your own passes")
        if booking.status is BookingStatus.CANCELLED:
            raise ConflictError("Cancelled bookings do not have an active pass")
        event = self._event_repo.get_by_id(booking.event_id)
        user = self._user_repo.get_by_id(booking.user_id)
        if event is None or user is None:
            raise NotFoundError("Booking details not found")
        token = self._pass_signer.sign_pass(
            booking.id, event.id, user.id, booking.tickets
        )
        return BookingPass(
            booking_id=booking.id,
            pass_token=token,
            pass_code=f"PASS-{booking.id[:8].upper()}",
            tickets=booking.tickets,
            total_price=booking.total_price,
            booked_at=booking.booked_at,
            status=booking.status.value,
            attendee_name=user.name,
            attendee_email=user.email,
            event_id=event.id,
            event_code=event.event_code,
            event_name=event.name,
            event_venue=event.venue,
            event_category=event.category,
            event_datetime=event.event_datetime,
            maps_url=f"https://www.google.com/maps/search/?api=1&query={quote_plus(event.venue)}",
            banner_url=event.banner_url,
            logo_url=event.logo_url,
        )

    def verify_pass(self, pass_token: str) -> PassVerificationResult:
        claims = self._pass_signer.verify_pass_token(pass_token)
        if claims is None:
            return PassVerificationResult(
                valid=False, reason="Invalid or tampered pass signature"
            )
        booking = self._booking_repo.get_by_id(str(claims["booking_id"]))
        if booking is None:
            return PassVerificationResult(valid=False, reason="Booking not found")
        event = self._event_repo.get_by_id(booking.event_id)
        user = self._user_repo.get_by_id(booking.user_id)
        is_confirmed = booking.status is BookingStatus.CONFIRMED
        reason = (
            "Valid confirmed pass" if is_confirmed else "Booking has been cancelled"
        )
        return PassVerificationResult(
            valid=is_confirmed,
            reason=reason,
            booking_id=booking.id,
            status=booking.status.value,
            attendee_name=user.name if user else None,
            event_code=event.event_code if event else None,
            event_name=event.name if event else None,
            tickets=booking.tickets,
        )
