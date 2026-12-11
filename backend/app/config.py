from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./event_booking.db"
    jwt_secret_key: str = "dev-secret-key-change-in-production"
    jwt_expire_minutes: int = 60
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    seed_admin_email: str = "admin@eventhub.local"
    seed_admin_password: str = "AdminPass123!"
    seed_admin_name: str = "System Admin"


@lru_cache
def get_settings() -> Settings:
    return Settings()
