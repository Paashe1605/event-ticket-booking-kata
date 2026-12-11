from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.adapters.clock import SystemClock
from app.adapters.db.booking_repository import SqlAlchemyBookingRepository
from app.adapters.db.database import get_db
from app.adapters.db.event_repository import SqlAlchemyEventRepository
from app.adapters.db.user_repository import SqlAlchemyUserRepository
from app.adapters.security import Argon2PasswordHasher, JwtTokenService
from app.application.auth_service import AuthService
from app.application.booking_service import BookingService
from app.application.event_service import EventService
from app.application.ports import BookingRepository, EventRepository, UserRepository
from app.config import Settings, get_settings
from app.domain.entities import User, UserRole
from app.domain.exceptions import AuthenticationError, AuthorizationError

bearer_scheme = HTTPBearer(auto_error=False)


def get_user_repo(db: Annotated[Session, Depends(get_db)]) -> UserRepository:
    return SqlAlchemyUserRepository(db)


def get_event_repo(db: Annotated[Session, Depends(get_db)]) -> EventRepository:
    return SqlAlchemyEventRepository(db)


def get_booking_repo(db: Annotated[Session, Depends(get_db)]) -> BookingRepository:
    return SqlAlchemyBookingRepository(db)


def get_token_service(
    settings: Annotated[Settings, Depends(get_settings)],
) -> JwtTokenService:
    return JwtTokenService(settings.jwt_secret_key, settings.jwt_expire_minutes)


def get_auth_service(
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    token_service: Annotated[JwtTokenService, Depends(get_token_service)],
) -> AuthService:
    return AuthService(user_repo, Argon2PasswordHasher(), token_service)


def get_event_service(
    event_repo: Annotated[EventRepository, Depends(get_event_repo)],
) -> EventService:
    return EventService(event_repo, SystemClock())


def get_booking_service(
    event_repo: Annotated[EventRepository, Depends(get_event_repo)],
    booking_repo: Annotated[BookingRepository, Depends(get_booking_repo)],
) -> BookingService:
    return BookingService(event_repo, booking_repo, SystemClock())


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    token_service: Annotated[JwtTokenService, Depends(get_token_service)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
) -> User:
    if credentials is None:
        raise AuthenticationError("Not authenticated")
    claims = token_service.decode_access_token(credentials.credentials)
    user = user_repo.get_by_id(claims["sub"])
    if user is None:
        raise AuthenticationError("Invalid or expired token")
    return user


def require_admin(current_user: Annotated[User, Depends(get_current_user)]) -> User:
    if current_user.role is not UserRole.ADMIN:
        raise AuthorizationError("Admin access required")
    return current_user
