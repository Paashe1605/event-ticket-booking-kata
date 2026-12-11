from collections.abc import Generator
from functools import lru_cache
from typing import Any

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    pass


def _configure_sqlite(engine: Engine) -> None:
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_connection: Any, _: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA busy_timeout=30000")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def create_db_engine(database_url: str) -> Engine:
    is_sqlite = database_url.startswith("sqlite")
    connect_args = (
        {"check_same_thread": False, "timeout": 30} if is_sqlite else {}
    )
    engine = create_engine(database_url, connect_args=connect_args)
    if is_sqlite:
        _configure_sqlite(engine)
    return engine


def ensure_sqlite_columns(engine: Engine) -> None:
    if engine.dialect.name != "sqlite":
        return
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(events)"))}
        if not cols:
            return
        for col in ("banner_url", "logo_url"):
            if col not in cols:
                conn.execute(text(f"ALTER TABLE events ADD COLUMN {col} VARCHAR(500)"))


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    return sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )


@lru_cache
def get_engine() -> Engine:
    return create_db_engine(get_settings().database_url)


def get_db() -> Generator[Session, None, None]:
    session_factory = create_session_factory(get_engine())
    with session_factory() as session:
        yield session
