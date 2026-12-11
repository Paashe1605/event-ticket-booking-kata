# Architecture Decision Records (ADR)

## ADR-001: Ports & Adapters (Hexagonal) Layering
- **Context**: Core booking and validation rules must be verified via fast TDD unit tests without coupling to FastAPI or SQLAlchemy.
- **Decision**: Separate `backend/app/domain` (pure entities, business rules, domain exceptions — zero framework imports), `backend/app/application` (use cases + repository/clock ports), and `backend/app/adapters` (FastAPI routes + SQLAlchemy repositories).
- **Rejected**: Fat FastAPI route handlers mixing SQL queries and validation.
- **Consequences**: Domain tests run in milliseconds; database or API framework can be swapped cleanly.

## ADR-002: Database Strategy (File-Backed SQLite Local / PostgreSQL Production)
- **Context**: Assessment requires a real persisted database (no in-memory DB) and easy local evaluation.
- **Decision**: Use SQLAlchemy 2.0 driven by `DATABASE_URL`, defaulting to a local file-backed SQLite database (`./app.db`) for zero-friction local setup, while supporting PostgreSQL seamlessly in production via environment variable.
- **Rejected**: Requiring local Docker/Postgres installation just to run the reviewer's smoke test, or using an in-memory DB (prohibited).
- **Consequences**: Evaluators can boot the app in 2 commands locally; production runs on managed PostgreSQL with identical ORM queries.

## ADR-003: Atomic Conditional Updates for Concurrency Safety
- **Context**: Under high concurrency (e.g., 1 lakh users rushing limited seats), naive read-then-write (`if seats >= n: seats -= n`) causes race conditions and overselling.
- **Decision**: Perform seat decrements via atomic conditional SQL updates (`UPDATE events SET seats_available = seats_available - :n WHERE id = :id AND seats_available >= :n`) and atomic conditional status flips on cancellation (`WHERE id = :id AND status = 'confirmed'`), verifying affected row count = 1 inside a transaction.
- **Rejected**: Application-level Python locks (fails across multiple worker processes).
- **Consequences**: Overselling and double-cancellation are mathematically impossible at the database layer across both SQLite and PostgreSQL.

## ADR-004: Stateless JWT RBAC (Deferring Google OAuth)
- **Context**: Kata specifies `POST /api/auth/register` and `POST /api/auth/login` with JWT.
- **Decision**: Implement Argon2 password hashing + signed HS256 JWT tokens carrying `sub` (user ID) and `role` (`USER`/`ADMIN`). Defer third-party Google OAuth to avoid requiring external OAuth client credentials during local evaluation.
- **Rejected**: Adding unrequested OAuth dependencies that complicate local setup and violate YAGNI.
- **Consequences**: Zero external auth dependencies; clean, testable RBAC boundaries.

## ADR-005: Zero-Dependency Theme & Multi-Language (i18n)
- **Context**: Deliver strong end-user comfort (Light/Dark theme + `en`, `hi`, `gu`, `es`) without bloating the frontend bundle or violating anti-bloat rules.
- **Decision**: Implement a typed React Context dictionary (~60 lines) and Tailwind `dark:` class toggle persisted in `localStorage`.
- **Rejected**: Heavy i18n frameworks (`i18next` + loader plugins) unnecessary for a focused SPA.
- **Consequences**: Fast bundle, zero extra dependencies, 100% type-safe translation keys.


## ADR-006: Deterministic-First Grounded Concierge (`Tixie` via `AssistantPort`)

- **Context**: Users and Admins benefit from natural-language assistance for discovering events, preparing bookings, checking passes, and drafting events or viewing analytics—without hallucinated seat counts, external API fragility, or unconfirmed DB mutations.
- **Decision**: Define `AssistantPort` in the application layer and implement `TixieService` as a zero-external-API, deterministic engine backed strictly by `EventRepository`, `BookingRepository`, `AdminRepository`, and `Clock`. Mutating actions (`book_tickets`, `prefill_event`) return structured Human-in-the-Loop action cards requiring explicit user confirmation via existing transactional endpoints.
- **Consequences**: Zero-crash reliability, strict RBAC enforcement before querying admin data, 100% grounded responses, and clean future swappability behind `AssistantPort`.
