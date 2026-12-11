import pytest

from app.application.auth_service import AuthService
from app.domain.entities import User, UserRole
from app.domain.exceptions import AuthenticationError, ConflictError, ValidationError


class FakeUserRepository:
    def __init__(self) -> None:
        self._users: dict[str, User] = {}

    def get_by_email(self, email: str) -> User | None:
        return next((u for u in self._users.values() if u.email == email), None)

    def get_by_id(self, user_id: str) -> User | None:
        return self._users.get(user_id)

    def add(self, user: User) -> User:
        self._users[user.id] = user
        return user


class FakePasswordHasher:
    def hash(self, plain_password: str) -> str:
        return f"hashed:{plain_password}"

    def verify(self, plain_password: str, hashed_password: str) -> bool:
        return hashed_password == f"hashed:{plain_password}"


class FakeTokenService:
    def create_access_token(self, user_id: str, role: UserRole) -> str:
        return f"token:{user_id}:{role.value}"

    def decode_access_token(self, token: str) -> dict[str, str]:
        _, user_id, role = token.split(":")
        return {"sub": user_id, "role": role}


def _make_service() -> AuthService:
    return AuthService(FakeUserRepository(), FakePasswordHasher(), FakeTokenService())


def test_register_normalizes_email_hashes_password_and_defaults_to_user() -> None:
    service = _make_service()

    user = service.register("  Alice  ", "  Alice@Example.COM ", "strongpass")

    assert user.name == "Alice"
    assert user.email == "alice@example.com"
    assert user.password_hash == "hashed:strongpass"
    assert user.role is UserRole.USER


def test_register_rejects_duplicate_email_case_insensitively() -> None:
    service = _make_service()
    service.register("Alice", "alice@example.com", "strongpass")

    with pytest.raises(ConflictError):
        service.register("Alice 2", "  ALICE@EXAMPLE.COM ", "strongpass")


@pytest.mark.parametrize(
    ("name", "email", "password"),
    [
        ("   ", "alice@example.com", "strongpass"),
        ("Alice", "not-an-email", "strongpass"),
        ("Alice", "alice@example.com", "short"),
    ],
)
def test_register_rejects_invalid_inputs(
    name: str, email: str, password: str
) -> None:
    service = _make_service()

    with pytest.raises(ValidationError):
        service.register(name, email, password)


def test_login_returns_token_and_user_for_valid_credentials() -> None:
    service = _make_service()
    created = service.register("Alice", "alice@example.com", "strongpass")

    token, user = service.login("  ALICE@example.com ", "strongpass")

    assert user == created
    assert token == f"token:{created.id}:USER"


def test_login_raises_generic_error_on_bad_email_or_password() -> None:
    service = _make_service()
    service.register("Alice", "alice@example.com", "strongpass")

    with pytest.raises(AuthenticationError) as bad_email:
        service.login("unknown@example.com", "strongpass")
    with pytest.raises(AuthenticationError) as bad_pass:
        service.login("alice@example.com", "wrongpass")

    assert str(bad_email.value) == str(bad_pass.value)
