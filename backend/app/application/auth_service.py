import uuid
from datetime import UTC, datetime

from app.application.ports import PasswordHasher, TokenService, UserRepository
from app.domain.entities import User, UserRole
from app.domain.exceptions import AuthenticationError, ConflictError, ValidationError


def _is_valid_email(email: str) -> bool:
    if " " in email or "@" not in email:
        return False
    local, _, domain = email.partition("@")
    return bool(local) and "." in domain and not domain.startswith(".")


class AuthService:
    def __init__(
        self,
        user_repo: UserRepository,
        password_hasher: PasswordHasher,
        token_service: TokenService,
    ) -> None:
        self._user_repo = user_repo
        self._password_hasher = password_hasher
        self._token_service = token_service

    def register(self, name: str, email: str, password: str) -> User:
        clean_name = name.strip()
        clean_email = email.strip().lower()
        if not clean_name or len(clean_name) > 120:
            raise ValidationError("Name must be between 1 and 120 characters")
        if not _is_valid_email(clean_email):
            raise ValidationError("Invalid email address")
        if len(password) < 8 or len(password) > 128:
            raise ValidationError("Password must be between 8 and 128 characters")
        if self._user_repo.get_by_email(clean_email) is not None:
            raise ConflictError("Email is already registered")

        user = User(
            id=str(uuid.uuid4()),
            name=clean_name,
            email=clean_email,
            password_hash=self._password_hasher.hash(password),
            role=UserRole.USER,
            created_at=datetime.now(UTC),
        )
        return self._user_repo.add(user)

    def login(self, email: str, password: str) -> tuple[str, User]:
        if len(password) > 128:
            raise ValidationError("Password must not exceed 128 characters")
        clean_email = email.strip().lower()
        user = self._user_repo.get_by_email(clean_email)
        if user is None or not self._password_hasher.verify(
            password, user.password_hash
        ):
            raise AuthenticationError("Invalid email or password")
        token = self._token_service.create_access_token(user.id, user.role)
        return token, user
