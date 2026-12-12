from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import Engine

from app.adapters.api.admin_routes import router as admin_router
from app.adapters.api.assistant_routes import router as assistant_router
from app.adapters.api.auth_routes import router as auth_router
from app.adapters.api.booking_routes import router as booking_router
from app.adapters.api.event_routes import router as event_router
from app.adapters.api.pass_routes import router as pass_router
from app.adapters.api.security_middleware import (
    InMemoryRateLimiter,
    RateLimitMiddleware,
    SecurityHeadersMiddleware,
)
from app.adapters.db import models
from app.adapters.db.database import ensure_sqlite_columns, get_engine
from app.config import get_settings
from app.domain.exceptions import (
    AuthenticationError,
    AuthorizationError,
    ConflictError,
    DomainError,
    NotFoundError,
    ValidationError,
)

_ERROR_STATUS_MAP: dict[type[DomainError], int] = {
    ValidationError: 400,
    AuthenticationError: 401,
    AuthorizationError: 403,
    NotFoundError: 404,
    ConflictError: 409,
}


def _register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainError)
    def handle_domain_error(_: Request, exc: DomainError) -> JSONResponse:
        status_code = _ERROR_STATUS_MAP.get(type(exc), 400)
        return JSONResponse(status_code=status_code, content={"detail": exc.message})


def create_app(engine: Engine | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        target_engine = engine or get_engine()
        models.Base.metadata.create_all(bind=target_engine)
        ensure_sqlite_columns(target_engine)
        yield

    settings = get_settings()
    limiter = InMemoryRateLimiter(
        settings.rate_limit_requests, settings.rate_limit_window_seconds
    )
    app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
    app.add_middleware(RateLimitMiddleware, limiter=limiter)
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    _register_exception_handlers(app)
    app.include_router(auth_router)
    app.include_router(event_router)
    app.include_router(booking_router)
    app.include_router(pass_router)
    app.include_router(admin_router)
    app.include_router(assistant_router)

    @app.get("/api/health")
    def health_check() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
