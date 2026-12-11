from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.domain.entities import UserRole
from tests.integration.test_pass_and_admin_api import _auth_header, _event_payload


def test_assistant_requires_authentication(client: TestClient) -> None:
    resp = client.post("/api/assistant/chat", json={"message": "hello", "lang": "en"})
    assert resp.status_code == 401


def test_user_discovery_and_booking_proposal_via_api(
    client: TestClient, db_session: Session
) -> None:
    admin_hdrs = _auth_header(client, db_session, UserRole.ADMIN, "Admin")
    user_hdrs = _auth_header(client, db_session, UserRole.USER, "Alice")

    ev = client.post("/api/events", json=_event_payload("CONF-99"), headers=admin_hdrs).json()
    past = _event_payload("OLD-99")
    past["event_datetime"] = (datetime.now(UTC) - timedelta(days=1)).isoformat()
    client.post("/api/events", json=past, headers=admin_hdrs)

    disc = client.post(
        "/api/assistant/chat",
        json={"message": "Show upcoming events", "lang": "en"},
        headers=user_hdrs,
    )
    assert disc.status_code == 200
    assert "CONF-99" in disc.json()["sources"]
    assert "OLD-99" not in disc.json()["message"]

    prop = client.post(
        "/api/assistant/chat",
        json={"message": "book 2 tickets for CONF-99", "lang": "en"},
        headers=user_hdrs,
    )
    assert prop.status_code == 200
    body = prop.json()
    assert body["action"]["type"] == "book_tickets"
    assert body["action"]["payload"]["tickets"] == 2
    assert body["action"]["payload"]["total_price"] == "120.00"

    # Confirm seats were NOT decremented prematurely
    ev_after = client.get("/api/events", headers=user_hdrs).json()
    matched = next(item for item in ev_after if item["id"] == ev["id"])
    assert matched["seats_available"] == 10


def test_assistant_rbac_and_lang_hint_via_api(
    client: TestClient, db_session: Session
) -> None:
    admin_hdrs = _auth_header(client, db_session, UserRole.ADMIN, "Admin")
    user_hdrs = _auth_header(client, db_session, UserRole.USER, "Bob")
    client.post("/api/events", json=_event_payload("CONF-88"), headers=admin_hdrs)

    denied = client.post(
        "/api/assistant/chat",
        json={"message": "Show analytics report", "lang": "gu"},
        headers=user_hdrs,
    )
    assert denied.status_code == 200
    assert denied.json()["detected_lang"] == "gu"
    assert denied.json()["action"] is None

    draft = client.post(
        "/api/assistant/chat",
        json={"message": "create concert event Jazz Night at Pune", "lang": "en"},
        headers=admin_hdrs,
    )
    assert draft.status_code == 200
    assert draft.json()["action"]["type"] == "prefill_event"
    assert draft.json()["action"]["payload"]["venue"] == "Pune"
