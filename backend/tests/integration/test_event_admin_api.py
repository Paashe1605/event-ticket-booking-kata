import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.adapters.db.models import UserModel
from app.adapters.security import Argon2PasswordHasher
from app.domain.entities import UserRole


def _event_payload(code: str = "CONF-2026-01", price: str = "49.99") -> dict:
    dt = (datetime.now(UTC) + timedelta(days=10)).isoformat()
    return {
        "event_code": code,
        "name": "PyConf 2026",
        "venue": "Grand Arena",
        "category": "conference",
        "event_datetime": dt,
        "ticket_price": price,
        "seats_available": 120,
    }


def _auth_header(
    client: TestClient, db_session: Session, role: UserRole
) -> dict[str, str]:
    email = f"{role.value.lower()}-{uuid.uuid4().hex[:6]}@example.com"
    db_session.add(
        UserModel(
            id=str(uuid.uuid4()),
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
    return {"Authorization": f"Bearer {token}"}


def test_event_admin_routes_enforce_auth_and_rbac(
    client: TestClient, db_session: Session
) -> None:
    payload = _event_payload()
    user_headers = _auth_header(client, db_session, UserRole.USER)

    assert client.post("/api/events", json=payload).status_code == 401
    assert client.put("/api/events/abc", json=payload).status_code == 401
    assert client.delete("/api/events/abc").status_code == 401

    assert (
        client.post("/api/events", json=payload, headers=user_headers).status_code
        == 403
    )
    assert (
        client.put("/api/events/abc", json=payload, headers=user_headers).status_code
        == 403
    )
    assert (
        client.delete("/api/events/abc", headers=user_headers).status_code == 403
    )


def test_admin_create_event_and_reject_duplicate_code(
    client: TestClient, db_session: Session
) -> None:
    headers = _auth_header(client, db_session, UserRole.ADMIN)

    created = client.post(
        "/api/events", json=_event_payload("  conf-2026-01 "), headers=headers
    )
    duplicate = client.post(
        "/api/events", json=_event_payload("CONF-2026-01"), headers=headers
    )

    assert created.status_code == 201
    body = created.json()
    assert body["event_code"] == "CONF-2026-01"
    assert Decimal(str(body["ticket_price"])) == Decimal("49.99")
    assert duplicate.status_code == 409


def test_admin_update_event_rules_and_missing_id(
    client: TestClient, db_session: Session
) -> None:
    headers = _auth_header(client, db_session, UserRole.ADMIN)
    first_id = client.post(
        "/api/events", json=_event_payload("CONF-01"), headers=headers
    ).json()["id"]
    client.post("/api/events", json=_event_payload("CONF-02"), headers=headers)

    same_code = client.put(
        f"/api/events/{first_id}",
        json=_event_payload("conf-01", "89.50"),
        headers=headers,
    )
    collision = client.put(
        f"/api/events/{first_id}", json=_event_payload("CONF-02"), headers=headers
    )
    missing = client.put(
        "/api/events/non-existent", json=_event_payload("CONF-99"), headers=headers
    )

    assert same_code.status_code == 200
    assert Decimal(str(same_code.json()["ticket_price"])) == Decimal("89.50")
    assert collision.status_code == 409
    assert missing.status_code == 404


def test_admin_delete_event_and_missing_id(
    client: TestClient, db_session: Session
) -> None:
    headers = _auth_header(client, db_session, UserRole.ADMIN)
    event_id = client.post(
        "/api/events", json=_event_payload("DEL-01"), headers=headers
    ).json()["id"]

    deleted = client.delete(f"/api/events/{event_id}", headers=headers)
    missing = client.delete(f"/api/events/{event_id}", headers=headers)

    assert deleted.status_code == 204
    assert missing.status_code == 404
