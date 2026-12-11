import uuid
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.adapters.db.models import UserModel
from app.adapters.security import Argon2PasswordHasher
from app.domain.entities import UserRole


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


def _seed_event(
    client: TestClient,
    headers: dict[str, str],
    code: str,
    name: str,
    venue: str,
    category: str,
    dt: datetime,
    price: str,
) -> None:
    res = client.post(
        "/api/events",
        headers=headers,
        json={
            "event_code": code,
            "name": name,
            "venue": venue,
            "category": category,
            "event_datetime": dt.isoformat(),
            "ticket_price": price,
            "seats_available": 100,
        },
    )
    assert res.status_code == 201


def test_event_query_routes_require_authentication(client: TestClient) -> None:
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401


def test_list_upcoming_events_sorts_ascending_and_paginates(
    client: TestClient, db_session: Session
) -> None:
    admin = _auth_header(client, db_session, UserRole.ADMIN)
    user = _auth_header(client, db_session, UserRole.USER)
    now = datetime.now(UTC)

    _seed_event(
        client, admin, "PAST-1", "Past Show", "Hall A", "music",
        now - timedelta(hours=2), "20.00",
    )
    _seed_event(
        client, admin, "UP-2", "Second Event", "Hall B", "tech",
        now + timedelta(days=5), "40.00",
    )
    _seed_event(
        client, admin, "UP-1", "First Event", "Hall A", "tech",
        now + timedelta(days=1), "30.00",
    )
    _seed_event(
        client, admin, "UP-3", "Third Event", "Hall C", "tech",
        now + timedelta(days=9), "50.00",
    )

    page1 = client.get("/api/events?limit=2&offset=0", headers=user)
    page2 = client.get("/api/events?limit=2&offset=2", headers=user)

    assert page1.status_code == 200
    assert [e["event_code"] for e in page1.json()] == ["UP-1", "UP-2"]
    assert [e["event_code"] for e in page2.json()] == ["UP-3"]


def test_search_events_filters_by_fields_and_ranges(
    client: TestClient, db_session: Session
) -> None:
    admin = _auth_header(client, db_session, UserRole.ADMIN)
    user = _auth_header(client, db_session, UserRole.USER)
    now = datetime.now(UTC)

    _seed_event(
        client, admin, "CONF-1", "Python Summit", "Grand Arena", "conference",
        now + timedelta(days=3), "50.00",
    )
    _seed_event(
        client, admin, "CONF-2", "Rust Summit", "Grand Hall", "conference",
        now + timedelta(days=8), "120.00",
    )
    _seed_event(
        client, admin, "ROCK-1", "Indie Rock Night", "Grand Arena", "concert",
        now + timedelta(days=4), "35.00",
    )

    by_name = client.get("/api/events/search?name=summit", headers=user)
    by_venue = client.get("/api/events/search?venue=arena", headers=user)
    by_cat_price = client.get(
        "/api/events/search?category=CONFERENCE&min_price=40&max_price=80",
        headers=user,
    )
    date_from = (now + timedelta(days=4)).isoformat()
    date_to = (now + timedelta(days=9)).isoformat()
    by_date = client.get(
        "/api/events/search",
        params={"date_from": date_from, "date_to": date_to, "venue": "grand"},
        headers=user,
    )

    assert [e["event_code"] for e in by_name.json()] == ["CONF-1", "CONF-2"]
    assert [e["event_code"] for e in by_venue.json()] == ["CONF-1", "ROCK-1"]
    assert [e["event_code"] for e in by_cat_price.json()] == ["CONF-1"]
    assert [e["event_code"] for e in by_date.json()] == ["ROCK-1", "CONF-2"]


def test_search_events_rejects_inverted_price_or_date_ranges(
    client: TestClient, db_session: Session
) -> None:
    user = _auth_header(client, db_session, UserRole.USER)
    now = datetime.now(UTC)

    bad_price = client.get(
        "/api/events/search?min_price=100&max_price=50", headers=user
    )
    bad_dates = client.get(
        "/api/events/search",
        params={
            "date_from": (now + timedelta(days=5)).isoformat(),
            "date_to": (now + timedelta(days=1)).isoformat(),
        },
        headers=user,
    )

    assert bad_price.status_code == 400
    assert bad_dates.status_code == 400
