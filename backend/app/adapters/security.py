from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from pwdlib import PasswordHash

from app.domain.entities import UserRole
from app.domain.exceptions import AuthenticationError


class Argon2PasswordHasher:
    def __init__(self) -> None:
        self._hasher = PasswordHash.recommended()

    def hash(self, plain_password: str) -> str:
        return self._hasher.hash(plain_password)

    def verify(self, plain_password: str, hashed_password: str) -> bool:
        return self._hasher.verify(plain_password, hashed_password)


class JwtTokenService:
    def __init__(
        self, secret_key: str, expire_minutes: int, algorithm: str = "HS256"
    ) -> None:
        self._secret_key = secret_key
        self._expire_minutes = expire_minutes
        self._algorithm = algorithm

    def create_access_token(self, user_id: str, role: UserRole) -> str:
        expires_at = datetime.now(UTC) + timedelta(minutes=self._expire_minutes)
        payload = {
            "sub": user_id,
            "role": role.value,
            "typ": "access",
            "exp": expires_at,
        }
        return jwt.encode(payload, self._secret_key, algorithm=self._algorithm)

    def decode_access_token(self, token: str) -> dict[str, str]:
        try:
            payload = jwt.decode(
                token, self._secret_key, algorithms=[self._algorithm]
            )
        except jwt.PyJWTError as exc:
            raise AuthenticationError("Invalid or expired token") from exc
        sub = payload.get("sub")
        role = payload.get("role")
        if (
            payload.get("typ") != "access"
            or not isinstance(sub, str)
            or not isinstance(role, str)
        ):
            raise AuthenticationError("Invalid or expired token")
        return {"sub": sub, "role": role}


class PassTokenService:
    def __init__(self, secret_key: str, algorithm: str = "HS256") -> None:
        self._secret_key = secret_key
        self._algorithm = algorithm

    def sign_pass(
        self, booking_id: str, event_id: str, user_id: str, tickets: int
    ) -> str:
        payload = {
            "typ": "event_pass",
            "booking_id": booking_id,
            "event_id": event_id,
            "user_id": user_id,
            "tickets": tickets,
        }
        return jwt.encode(payload, self._secret_key, algorithm=self._algorithm)

    def verify_pass_token(self, token: str) -> dict[str, Any] | None:
        try:
            payload = jwt.decode(
                token, self._secret_key, algorithms=[self._algorithm]
            )
        except jwt.PyJWTError:
            return None
        if payload.get("typ") != "event_pass" or not isinstance(
            payload.get("booking_id"), str
        ):
            return None
        return payload
