import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.adapters.clock import SystemClock
from app.adapters.db.booking_repository import SqlAlchemyBookingRepository
from app.adapters.db.database import create_session_factory
from app.adapters.db.event_repository import SqlAlchemyEventRepository
from app.adapters.db.models import BookingModel, EventModel, UserModel
from app.adapters.security import Argon2PasswordHasher
from app.application.booking_service import BookingService
from app.domain.entities import UserRole
from app.domain.exceptions import ConflictError


def _create_user_and_header(
    client: TestClient, db_session: Session, role: UserRole
) -> tuple[str, dict[str, str]]:
    user_id = str(uuid.uuid4())
    email = f"{role.value.lower()}-{uuid.uuid4().hex[:6]}@example.com"
    db_session.add(
        UserModel(
            id=user_id,
            name=role.value,
            email=email,
            password_hash=Argon2PasswordHasher().hash("strongpass123"),
            role=role.value,
            created_at=datetime.now(UTC),
        )
    )
    db_session.commit()
    token = client.post(
        "/api/auth/login", json={"email": email, "password": "strongpass123"}
    ).json()["access_token"]
    return user_id, {"Authorization": f"Bearer {token}"}


def _seed_event(
    db_session: Session, seats: int = 10, offset_hours: int = 48
) -> str:
    event_id = str(uuid.uuid4())
    db_session.add(
        EventModel(
            id=event_id,
            event_code=f"EVT-{uuid.uuid4().hex[:6].upper()}",
            name="Live Concert",
            venue="Arena",
            category="concert",
            event_datetime=datetime.now(UTC) + timedelta(hours=offset_hours),
            ticket_price=Decimal("40.00"),
            seats_available=seats,
        )
    )
    db_session.commit()
    return event_id


def test_book_tickets_happy_path_and_invalid_inputs(
    client: TestClient, db_session: Session
) -> None:
    _, user_headers = _create_user_and_header(client, db_session, UserRole.USER)
    event_id = _seed_event(db_session, seats=5)

    assert (
        client.post(f"/api/events/{event_id}/book", json={"tickets": 1}).status_code
        == 401
    )

    ok = client.post(
        f"/api/events/{event_id}/book", json={"tickets": 2}, headers=user_headers
    )
    assert ok.status_code == 201
    assert ok.json()["status"] == "confirmed"
    assert Decimal(str(ok.json()["total_price"])) == Decimal("80.00")

    for bad_payload in [{"tickets": 0}, {"tickets": -1}, {"tickets": 1.5}]:
        res = client.post(
            f"/api/events/{event_id}/book", json=bad_payload, headers=user_headers
        )
        assert res.status_code in (400, 422)

    db_session.expire_all()
    assert db_session.get(EventModel, event_id).seats_available == 3  # type: ignore[union-attr]


def test_book_tickets_rejects_oversell_past_and_missing_event(
    client: TestClient, db_session: Session
) -> None:
    _, user_headers = _create_user_and_header(client, db_session, UserRole.USER)
    future_id = _seed_event(db_session, seats=2, offset_hours=24)
    past_id = _seed_event(db_session, seats=5, offset_hours=-2)

    oversell = client.post(
        f"/api/events/{future_id}/book", json={"tickets": 3}, headers=user_headers
    )
    past = client.post(
        f"/api/events/{past_id}/book", json={"tickets": 1}, headers=user_headers
    )
    missing = client.post(
        "/api/events/non-existent/book", json={"tickets": 1}, headers=user_headers
    )

    assert oversell.status_code == 409
    assert past.status_code == 400
    assert missing.status_code == 404
    db_session.expire_all()
    assert db_session.get(EventModel, future_id).seats_available == 2  # type: ignore[union-attr]
    assert db_session.get(EventModel, past_id).seats_available == 5  # type: ignore[union-attr]


def test_add_seats_rbac_validation_and_persistence(
    client: TestClient, db_session: Session
) -> None:
    _, user_headers = _create_user_and_header(client, db_session, UserRole.USER)
    _, admin_headers = _create_user_and_header(client, db_session, UserRole.ADMIN)
    event_id = _seed_event(db_session, seats=4)

    forbidden = client.post(
        f"/api/events/{event_id}/add-seats", json={"seats": 5}, headers=user_headers
    )
    ok = client.post(
        f"/api/events/{event_id}/add-seats", json={"seats": 6}, headers=admin_headers
    )
    bad = client.post(
        f"/api/events/{event_id}/add-seats", json={"seats": 0}, headers=admin_headers
    )
    missing = client.post(
        "/api/events/missing/add-seats", json={"seats": 2}, headers=admin_headers
    )

    assert forbidden.status_code == 403
    assert ok.status_code == 200
    assert ok.json()["seats_available"] == 10
    assert bad.status_code in (400, 422)
    assert missing.status_code == 404


def test_concurrent_bookings_never_oversell(
    client: TestClient, db_engine: Engine, db_session: Session
) -> None:
    user_id, _ = _create_user_and_header(client, db_session, UserRole.USER)
    event_id = _seed_event(db_session, seats=2, offset_hours=24)
    session_factory = create_session_factory(db_engine)

    def attempt_booking() -> str:
        with session_factory() as worker_session:
            service = BookingService(
                SqlAlchemyEventRepository(worker_session),
                SqlAlchemyBookingRepository(worker_session),
                SystemClock(),
            )
            try:
                service.book_tickets(user_id, event_id, 1)
                return "booked"
            except ConflictError:
                return "conflict"

    with ThreadPoolExecutor(max_workers=5) as pool:
        outcomes = list(pool.map(lambda _: attempt_booking(), range(5)))

    assert outcomes.count("booked") == 2
    assert outcomes.count("conflict") == 3
    db_session.expire_all()
    booking_count = db_session.scalar(
        select(func.count(BookingModel.id)).where(BookingModel.event_id == event_id)
    )
    assert booking_count == 2
    assert db_session.get(EventModel, event_id).seats_available == 0  # type: ignore[union-attr]
