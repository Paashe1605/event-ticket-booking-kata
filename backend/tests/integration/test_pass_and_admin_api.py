import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.adapters.db.database import create_db_engine, ensure_sqlite_columns
from app.adapters.db.models import UserModel
from app.adapters.security import Argon2PasswordHasher
from app.domain.entities import UserRole


def _auth_header(
    client: TestClient, db_session: Session, role: UserRole, name: str = "User"
) -> dict[str, str]:
    email = f"{role.value.lower()}-{uuid.uuid4().hex[:6]}@example.com"
    db_session.add(
        UserModel(
            id=str(uuid.uuid4()), name=name, email=email,
            password_hash=Argon2PasswordHasher().hash("strongpass123"),
            role=role.value, created_at=datetime.now(UTC),
        )
    )
    db_session.commit()
    token = client.post(
        "/api/auth/login", json={"email": email, "password": "strongpass123"}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _event_payload(code: str = "PASS-01", banner: str | None = None) -> dict:
    dt = (datetime.now(UTC) + timedelta(days=5)).isoformat()
    payload: dict = {
        "event_code": code, "name": "Dev Summit", "venue": "Metro Hall",
        "category": "conference", "event_datetime": dt,
        "ticket_price": "60.00", "seats_available": 10,
    }
    if banner is not None:
        payload["banner_url"] = banner
    return payload


def test_event_media_validation_and_sqlite_column_upgrade(
    client: TestClient, db_session: Session, tmp_path: Path
) -> None:
    admin = _auth_header(client, db_session, UserRole.ADMIN)
    bad = client.post(
        "/api/events", json=_event_payload("BAD-URL", "javascript:alert(1)"), headers=admin
    )
    good = client.post(
        "/api/events", json=_event_payload("GOOD-URL", "https://img.example.com/a.jpg"), headers=admin
    )
    assert bad.status_code == 400
    assert good.status_code == 201
    assert good.json()["banner_url"] == "https://img.example.com/a.jpg"

    legacy_engine = create_db_engine(f"sqlite:///{tmp_path / 'legacy.db'}")
    with legacy_engine.begin() as conn:
        conn.execute(text("CREATE TABLE events (id VARCHAR(36) PRIMARY KEY)"))
    ensure_sqlite_columns(legacy_engine)
    with legacy_engine.connect() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(events)"))}
    legacy_engine.dispose()
    assert {"banner_url", "logo_url"}.issubset(cols)


def test_booking_pass_and_admin_verification_lifecycle(
    client: TestClient, db_session: Session
) -> None:
    admin = _auth_header(client, db_session, UserRole.ADMIN)
    owner = _auth_header(client, db_session, UserRole.USER, name="Alice")
    other = _auth_header(client, db_session, UserRole.USER, name="Bob")

    event_id = client.post("/api/events", json=_event_payload("CONF-9"), headers=admin).json()["id"]
    booking_id = client.post(
        f"/api/events/{event_id}/book", json={"tickets": 2}, headers=owner
    ).json()["id"]

    assert client.get(f"/api/bookings/{booking_id}/pass", headers=other).status_code == 403
    pass_res = client.get(f"/api/bookings/{booking_id}/pass", headers=owner)
    assert pass_res.status_code == 200
    pass_token = pass_res.json()["pass_token"]
    assert "Metro+Hall" in pass_res.json()["maps_url"]

    assert client.post(
        "/api/bookings/verify-pass", json={"pass_token": pass_token}, headers=owner
    ).status_code == 403

    valid = client.post(
        "/api/bookings/verify-pass", json={"pass_token": pass_token}, headers=admin
    )
    tampered = client.post(
        "/api/bookings/verify-pass", json={"pass_token": pass_token + "x"}, headers=admin
    )
    assert valid.status_code == 200 and valid.json()["valid"] is True
    assert tampered.status_code == 200 and tampered.json()["valid"] is False

    client.post(f"/api/bookings/{booking_id}/cancel", headers=owner)
    assert client.get(f"/api/bookings/{booking_id}/pass", headers=owner).status_code == 409
    after_cancel = client.post(
        "/api/bookings/verify-pass", json={"pass_token": pass_token}, headers=admin
    )
    assert after_cancel.json()["valid"] is False
    assert "cancelled" in after_cancel.json()["reason"].lower()


def test_admin_analytics_and_formula_safe_csv_export(
    client: TestClient, db_session: Session
) -> None:
    admin = _auth_header(client, db_session, UserRole.ADMIN)
    user = _auth_header(client, db_session, UserRole.USER, name="=SUM(1,2)")

    e1 = client.post("/api/events", json=_event_payload("ANA-1"), headers=admin).json()["id"]
    b1 = client.post(f"/api/events/{e1}/book", json={"tickets": 3}, headers=user).json()["id"]
    b2 = client.post(f"/api/events/{e1}/book", json={"tickets": 2}, headers=user).json()["id"]
    client.post(f"/api/bookings/{b2}/cancel", headers=user)

    assert client.get("/api/admin/analytics", headers=user).status_code == 403
    analytics = client.get("/api/admin/analytics", headers=admin)
    assert analytics.status_code == 200
    data = analytics.json()
    assert data["confirmed_tickets_sold"] == 3
    assert Decimal(str(data["gross_revenue"])) == Decimal("180.00")
    assert data["occupancy_rate"] == 30.0

    assert client.get(f"/api/admin/events/{e1}/attendees.csv", headers=user).status_code == 403
    assert client.get("/api/admin/events/missing/attendees.csv", headers=admin).status_code == 404
    csv_res = client.get(f"/api/admin/events/{e1}/attendees.csv", headers=admin)
    assert csv_res.status_code == 200
    assert "attendees-ANA-1.csv" in csv_res.headers["content-disposition"]
    assert "'=SUM(1,2)" in csv_res.text
    assert b1 in csv_res.text
