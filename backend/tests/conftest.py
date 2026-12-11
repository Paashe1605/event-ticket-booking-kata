from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.adapters.db import models
from app.adapters.db.database import (
    create_db_engine,
    create_session_factory,
    get_db,
)
from app.main import create_app


@pytest.fixture
def db_engine(tmp_path: Path) -> Generator[Engine, None, None]:
    db_file = tmp_path / "test_event_booking.db"
    engine = create_db_engine(f"sqlite:///{db_file}")
    models.Base.metadata.create_all(bind=engine)
    try:
        yield engine
    finally:
        engine.dispose()


@pytest.fixture
def db_session(db_engine: Engine) -> Generator[Session, None, None]:
    session_factory = create_session_factory(db_engine)
    with session_factory() as session:
        yield session


@pytest.fixture
def client(
    db_engine: Engine, db_session: Session
) -> Generator[TestClient, None, None]:
    app = create_app(engine=db_engine)

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
