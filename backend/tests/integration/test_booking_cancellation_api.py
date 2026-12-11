import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.adapters.clock import SystemClock
from app.adapters.db.booking_repository import SqlAlchemyBookingRepository
from app.adapters.db.database import create_session_factory
from app.adapters.db.event_repository import SqlAlchemyEventRepository
from app.adapters.db.models import EventModel, UserModel
from app.adapters.security import Argon2PasswordHasher
from app.application.booking_service import BookingService
from app.config import get_settings
from app.domain.entities import UserRole
from app.domain.exceptions import ConflictError
from app.seed import seed_admin


def _user_and_header(
    client: TestClient, db_session: Session, role: UserRole
) -> tuple[str, dict[str, str]]:
    uid = str(uuid.uuid4())
    email = f"{role.value.lower()}-{uuid.uuid4().hex[:6]}@example.com"
    db_session.add(
        UserModel(
            id=uid, name=role.value, email=email,
            password_hash=Argon2PasswordHasher().hash("strongpass123"),
            role=role.value, created_at=datetime.now(UTC),
        )
    )
    db_session.commit()
    token = client.post(
        "/api/auth/login", json={"email": email, "password": "strongpass123"}
    ).json()["access_token"]
    return uid, {"Authorization": f"Bearer {token}"}


def _seed_event(db_session: Session, seats: int = 10, offset_hours: int = 48) -> str:
    eid = str(uuid.uuid4())
    db_session.add(
        EventModel(
            id=eid, event_code=f"EVT-{uuid.uuid4().hex[:6].upper()}",
            name="Jazz Night", venue="Blue Hall", category="concert",
            event_datetime=datetime.now(UTC) + timedelta(hours=offset_hours),
            ticket_price=Decimal("30.00"), seats_available=seats,
        )
    )
    db_session.commit()
    return eid


def test_my_bookings_returns_only_own_bookings_newest_first(
    client: TestClient, db_session: Session
) -> None:
    assert client.get("/api/bookings/me").status_code == 401
    _, user1 = _user_and_header(client, db_session, UserRole.USER)
    _, user2 = _user_and_header(client, db_session, UserRole.USER)
    e1 = _seed_event(db_session, seats=10)
    e2 = _seed_event(db_session, seats=10)

    b1 = client.post(f"/api/events/{e1}/book", json={"tickets": 1}, headers=user1).json()
    b2 = client.post(f"/api/events/{e2}/book", json={"tickets": 2}, headers=user1).json()
    client.post(f"/api/events/{e1}/book", json={"tickets": 1}, headers=user2)

    res = client.get("/api/bookings/me", headers=user1)
    assert res.status_code == 200
    items = res.json()
    assert [i["id"] for i in items] == [b2["id"], b1["id"]]
    assert items[0]["event_name"] == "Jazz Night"


def test_cancel_booking_rules_and_delete_event_conflict(
    client: TestClient, db_session: Session
) -> None:
    _, owner = _user_and_header(client, db_session, UserRole.USER)
    _, other = _user_and_header(client, db_session, UserRole.USER)
    _, admin = _user_and_header(client, db_session, UserRole.ADMIN)
    eid = _seed_event(db_session, seats=10, offset_hours=24)
    bkg = client.post(f"/api/events/{eid}/book", json={"tickets": 3}, headers=owner).json()
    bid = bkg["id"]

    assert client.delete(f"/api/events/{eid}", headers=admin).status_code == 409
    assert client.post(f"/api/bookings/{bid}/cancel", headers=other).status_code == 403
    assert client.post("/api/bookings/missing/cancel", headers=owner).status_code == 404

    ok = client.post(f"/api/bookings/{bid}/cancel", headers=owner)
    dup = client.post(f"/api/bookings/{bid}/cancel", headers=owner)
    assert ok.status_code == 200
    assert ok.json()["status"] == "cancelled"
    assert dup.status_code == 409
    db_session.expire_all()
    assert db_session.get(EventModel, eid).seats_available == 10  # type: ignore[union-attr]

    past_eid = _seed_event(db_session, seats=5, offset_hours=1)
    past_bid = client.post(f"/api/events/{past_eid}/book", json={"tickets": 1}, headers=owner).json()["id"]
    db_session.get(EventModel, past_eid).event_datetime = datetime.now(UTC) - timedelta(minutes=5)  # type: ignore[union-attr]
    db_session.commit()
    assert client.post(f"/api/bookings/{past_bid}/cancel", headers=owner).status_code == 400


def test_concurrent_cancellations_restore_seats_once(
    client: TestClient, db_engine: Engine, db_session: Session
) -> None:
    uid, headers = _user_and_header(client, db_session, UserRole.USER)
    eid = _seed_event(db_session, seats=10, offset_hours=24)
    bid = client.post(f"/api/events/{eid}/book", json={"tickets": 2}, headers=headers).json()["id"]
    factory = create_session_factory(db_engine)

    def attempt_cancel() -> str:
        with factory() as s:
            svc = BookingService(SqlAlchemyEventRepository(s), SqlAlchemyBookingRepository(s), SystemClock())
            try:
                svc.cancel_booking(uid, bid)
                return "cancelled"
            except ConflictError:
                return "conflict"

    with ThreadPoolExecutor(max_workers=5) as pool:
        outcomes = list(pool.map(lambda _: attempt_cancel(), range(5)))

    assert outcomes.count("cancelled") == 1
    assert outcomes.count("conflict") == 4
    db_session.expire_all()
    assert db_session.get(EventModel, eid).seats_available == 10  # type: ignore[union-attr]


def test_seed_admin_is_idempotent(db_session: Session) -> None:
    first = seed_admin(db_session, email="root@eventhub.local", password="ChangeMe123!")
    second = seed_admin(db_session, email="root@eventhub.local", password="ChangeMe123!")
    assert first.role is UserRole.ADMIN
    assert second.id == first.id


def test_seeded_admin_can_login_via_api(
    client: TestClient, db_session: Session
) -> None:
    admin = seed_admin(db_session)
    res = client.post(
        "/api/auth/login",
        json={"email": admin.email, "password": get_settings().seed_admin_password},
    )

    assert res.status_code == 200
    assert res.json()["user"]["role"] == "ADMIN"
