import uuid
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.adapters.db import models
from app.adapters.db.database import create_session_factory, get_engine
from app.adapters.db.user_repository import SqlAlchemyUserRepository
from app.adapters.security import Argon2PasswordHasher
from app.config import get_settings
from app.domain.entities import User, UserRole


def seed_admin(
    session: Session,
    email: str | None = None,
    password: str | None = None,
    name: str | None = None,
) -> User:
    settings = get_settings()
    clean_email = (email or settings.seed_admin_email).strip().lower()
    repo = SqlAlchemyUserRepository(session)
    existing = repo.get_by_email(clean_email)
    if existing is not None:
        return existing
    admin = User(
        id=str(uuid.uuid4()),
        name=(name or settings.seed_admin_name).strip(),
        email=clean_email,
        password_hash=Argon2PasswordHasher().hash(
            password or settings.seed_admin_password
        ),
        role=UserRole.ADMIN,
        created_at=datetime.now(UTC),
    )
    return repo.add(admin)


def main() -> None:
    engine = get_engine()
    models.Base.metadata.create_all(bind=engine)
    with create_session_factory(engine)() as session:
        admin = seed_admin(session)
        print(f"Admin ready: {admin.email} ({admin.role.value})")


if __name__ == "__main__":
    main()
