from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import Settings


def test_health_endpoint_returns_ok(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_db_session_uses_file_backed_sqlite(db_session: Session) -> None:
    result = db_session.execute(text("SELECT 1")).scalar_one()
    db_name = db_session.get_bind().url.database

    assert result == 1
    assert db_name is not None
    assert db_name != ":memory:"


def test_settings_defaults() -> None:
    settings = Settings()

    assert settings.database_url == "sqlite:///./event_booking.db"
    assert settings.jwt_secret_key
    assert settings.jwt_expire_minutes > 0
