import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.adapters.api.dependencies import require_admin
from app.adapters.db.models import UserModel
from app.adapters.security import Argon2PasswordHasher
from app.domain.entities import User, UserRole


def _register(
    client: TestClient,
    name: str = "Alice",
    email: str = "alice@example.com",
    password: str = "strongpass",
    extra: dict[str, str] | None = None,
):
    payload = {"name": name, "email": email, "password": password, **(extra or {})}
    return client.post("/api/auth/register", json=payload)


def test_register_creates_user_without_password_hash(client: TestClient) -> None:
    response = _register(client, extra={"role": "ADMIN"})

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "alice@example.com"
    assert data["role"] == "USER"
    assert "password_hash" not in data


def test_register_rejects_duplicate_email_case_insensitively(
    client: TestClient,
) -> None:
    _register(client, email="alice@example.com")

    response = _register(client, email="ALICE@Example.com")

    assert response.status_code == 409


def test_register_rejects_invalid_email_and_short_password(
    client: TestClient,
) -> None:
    bad_email = _register(client, email="invalid-email")
    short_pw = _register(client, password="123")

    assert bad_email.status_code == 422
    assert short_pw.status_code == 400


def test_login_succeeds_and_rejects_invalid_credentials(client: TestClient) -> None:
    _register(client)

    ok = client.post(
        "/api/auth/login",
        json={"email": "ALICE@example.com", "password": "strongpass"},
    )
    bad_pw = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "wrongpassword"},
    )
    bad_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "strongpass"},
    )

    assert ok.status_code == 200
    body = ok.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == "alice@example.com"
    assert "password_hash" not in body["user"]
    assert bad_pw.status_code == 401
    assert bad_email.status_code == 401


def test_me_requires_valid_bearer_token(client: TestClient) -> None:
    _register(client)
    login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "strongpass"},
    )
    token = login.json()["access_token"]

    ok = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    missing = client.get("/api/auth/me")
    invalid = client.get(
        "/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}
    )

    assert ok.status_code == 200
    assert ok.json()["email"] == "alice@example.com"
    assert missing.status_code == 401
    assert invalid.status_code == 401


def test_require_admin_rejects_user_and_allows_admin(
    client: TestClient, db_session: Session
) -> None:
    @client.app.get("/api/test-admin")  # type: ignore[union-attr]
    def admin_probe(_: Annotated[User, Depends(require_admin)]) -> dict[str, str]:
        return {"ok": "admin"}

    _register(client, email="user@example.com")
    admin_model = UserModel(
        id=str(uuid.uuid4()),
        name="Admin",
        email="admin@example.com",
        password_hash=Argon2PasswordHasher().hash("adminpass123"),
        role=UserRole.ADMIN.value,
        created_at=datetime.now(UTC),
    )
    db_session.add(admin_model)
    db_session.commit()

    user_token = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "strongpass"},
    ).json()["access_token"]
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "adminpass123"},
    ).json()["access_token"]

    user_res = client.get(
        "/api/test-admin", headers={"Authorization": f"Bearer {user_token}"}
    )
    admin_res = client.get(
        "/api/test-admin", headers={"Authorization": f"Bearer {admin_token}"}
    )

    assert user_res.status_code == 403
    assert admin_res.status_code == 200
