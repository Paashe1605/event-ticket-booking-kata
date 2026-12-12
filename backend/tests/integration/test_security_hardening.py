import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.adapters.security import JwtTokenService, PassTokenService
from app.config import get_settings
from app.domain.entities import UserRole
from app.domain.exceptions import AuthenticationError
from app.main import create_app
from tests.integration.test_pass_and_admin_api import _auth_header, _event_payload


def test_pass_token_cannot_authenticate_api_session(
    client: TestClient, db_session: Session
) -> None:
    admin_hdrs = _auth_header(client, db_session, UserRole.ADMIN, "Admin")
    user_hdrs = _auth_header(client, db_session, UserRole.USER, "Alice")

    ev = client.post("/api/events", json=_event_payload("SEC-01"), headers=admin_hdrs).json()
    booking = client.post(
        f"/api/events/{ev['id']}/book", json={"tickets": 1}, headers=user_hdrs
    ).json()
    pass_resp = client.get(f"/api/bookings/{booking['id']}/pass", headers=user_hdrs)
    assert pass_resp.status_code == 200
    pass_token = pass_resp.json()["pass_token"]

    me_resp = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {pass_token}"}
    )
    assert me_resp.status_code == 401

    secret = get_settings().jwt_secret_key
    forged = jwt.encode(
        {"sub": booking["user_id"], "role": "USER", "typ": "event_pass"},
        secret,
        algorithm="HS256",
    )
    with pytest.raises(AuthenticationError):
        JwtTokenService(secret, 60).decode_access_token(forged)
    assert PassTokenService(secret).verify_pass_token(pass_token) is not None


def test_security_headers_and_auth_no_store(client: TestClient) -> None:
    health = client.get("/api/health")
    assert health.headers["X-Content-Type-Options"] == "nosniff"
    assert health.headers["X-Frame-Options"] == "DENY"
    assert health.headers["Referrer-Policy"] == "strict-origin-when-cross-origin"
    assert "camera=(self)" in health.headers["Permissions-Policy"]

    login = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "wrongpassword"},
    )
    assert login.headers.get("Cache-Control") == "no-store"


def test_oversized_password_rejected_before_argon2(client: TestClient) -> None:
    too_long = "A" * 200
    reg = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "long@example.com", "password": too_long},
    )
    assert reg.status_code in (400, 422)

    login = client.post(
        "/api/auth/login",
        json={"email": "long@example.com", "password": too_long},
    )
    assert login.status_code in (400, 422)


def test_rate_limiter_returns_429_with_retry_after(
    db_engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("RATE_LIMIT_REQUESTS", "3")
    monkeypatch.setenv("RATE_LIMIT_WINDOW_SECONDS", "60")
    get_settings.cache_clear()
    try:
        app = create_app(engine=db_engine)
        with TestClient(app) as local_client:
            for _ in range(3):
                resp = local_client.post(
                    "/api/auth/login",
                    json={"email": "u@example.com", "password": "badpassword"},
                )
                assert resp.status_code == 401

            blocked = local_client.post(
                "/api/auth/login",
                json={"email": "u@example.com", "password": "badpassword"},
            )
            assert blocked.status_code == 429
            assert int(blocked.headers["Retry-After"]) >= 1
            assert (
                blocked.json()["detail"]
                == "Too many requests. Please try again shortly."
            )
    finally:
        get_settings.cache_clear()
