# EventPass — Event Ticket Booking System

A full-stack, concurrency-safe **Event Ticket Booking System** built using strict **Test-Driven Development (Red → Green → Refactor)**, **Ports & Adapters (Hexagonal Architecture)**, and a clean mono-aesthetic **React + TypeScript + Tailwind CSS v4** frontend.

- System Specification: [`docs/SPEC.md`](docs/SPEC.md)
- Architecture Decision Records: [`docs/ADR.md`](docs/ADR.md)

---

## Architecture Summary (Ports & Adapters)

- **`backend/app/domain/`**: Pure Python entities (`User`, `Event`, `Booking`, `BookingWithEvent`, `EventSearchFilter`), value validation, price snapshot calculations, and `DomainError` hierarchy with **zero** framework, DB, or I/O imports.
- **`backend/app/application/`**: Use-case services (`AuthService`, `EventService`, `BookingService`) depending strictly on `typing.Protocol` ports (`UserRepository`, `EventRepository`, `BookingRepository`, `PasswordHasher`, `TokenService`, `Clock`).
- **`backend/app/adapters/`**: SQLAlchemy 2.0 repositories (atomic conditional SQL updates for concurrency-safe booking and cancellation), Argon2 + HS256 JWT security, `SystemClock`, and FastAPI routers mapped cleanly to HTTP status codes (`400`, `401`, `403`, `404`, `409`, `422`).
- **`frontend/src/`**: React 19 + TypeScript + Vite SPA featuring Light/Dark theme persistence, zero-dependency i18n (`en`, `hi`, `gu`, `es`), frosted-glass Navbar, split-canvas Auth UI, Events Dashboard with multi-criteria Search & Booking Modal, My Bookings with upcoming-only cancellation, and an RBAC-guarded Admin Console.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3.12+, FastAPI, SQLAlchemy 2.0, Pydantic v2 (`pydantic-settings`), PyJWT, Argon2 (`pwdlib`), SQLite (WAL) / PostgreSQL |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| **Testing & Lint** | Pytest, Ruff, Vitest, React Testing Library, jsdom, Oxlint |
| **CI/CD** | GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) |

---

## Local Setup & Run Commands

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Optional; defaults work out of the box with ./event_booking.db
```

Seed the default local Admin account (idempotent):

```bash
python -m app.seed
```

Default seeded Admin credentials (overridable via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `.env`):
- **Email**: `admin@eventpass.com`
- **Password**: `AdminPass123!`

Start the FastAPI server:

```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
cd frontend
npm ci
cp .env.example .env   # Optional; defaults VITE_API_BASE_URL to http://localhost:8000
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API Endpoint Reference

| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Service health check (`{"status": "ok"}`) |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account (`201`) |
| `POST` | `/api/auth/login` | Public | Authenticate and issue Bearer JWT (`200`) |
| `GET` | `/api/auth/me` | Bearer JWT | Restore authenticated user profile (`200`) |
| `GET` | `/api/events` | Bearer JWT | List upcoming events sorted ascending (`limit`, `offset`) |
| `GET` | `/api/events/search` | Bearer JWT | Filter events (`name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price`) |
| `POST` | `/api/events` | `ADMIN` | Create event with unique `event_code` (`201`) |
| `PUT` | `/api/events/{event_id}` | `ADMIN` | Update event details (`200`) |
| `DELETE` | `/api/events/{event_id}` | `ADMIN` | Delete event (`204`; `409` if bookings exist) |
| `POST` | `/api/events/{event_id}/book` | Bearer JWT | Atomically decrement seats & create `confirmed` booking (`201`) |
| `POST` | `/api/events/{event_id}/add-seats` | `ADMIN` | Atomically increment `seats_available` (`200`) |
| `GET` | `/api/bookings/me` | Bearer JWT | List authenticated user's bookings newest first (`200`) |
| `POST` | `/api/bookings/{booking_id}/cancel` | Owner JWT | Atomically cancel upcoming booking & restore seats (`200`) |
| `GET` | `/api/bookings/{booking_id}/pass` | Owner JWT | Generate HMAC-SHA256 signed QR pass & Google Maps link (`200`) |
| `POST` | `/api/bookings/verify-pass` | `ADMIN` | Verify signed pass token & live booking status (`200`) |
| `GET` | `/api/admin/analytics` | `ADMIN` | Live event, ticket, gross revenue & occupancy KPIs (`200`) |
| `GET` | `/api/admin/events/{event_id}/attendees.csv` | `ADMIN` | Formula-injection-safe CSV attendee export (`200`) |
| `POST` | `/api/assistant/chat` | Bearer JWT | **Tixie Concierge**: grounded live-DB Q&A & Human-in-the-Loop action cards (`200`) |

> **Tixie Concierge**: Tixie runs deterministically behind `AssistantPort` (`TixieService`) with zero external API dependencies, grounding every answer in live database records, enforcing RBAC before admin queries, and requiring explicit user confirmation on `book_tickets` / `prefill_event` action cards (see [ADR-006](docs/ADR.md)).

---

## Screenshots

> Add real application screenshots into `docs/screenshots/` to render them below:

| View | Preview |
|---|---|
| **Split-Canvas Auth** | ![Auth Split Canvas](docs/screenshots/auth-split.png) |
| **Upcoming Events Dashboard** | ![Events Dashboard](docs/screenshots/events-dashboard.png) |
| **Booking Modal** | ![Booking Modal](docs/screenshots/booking-modal.png) |
| **My Bookings & Cancel** | ![My Bookings](docs/screenshots/my-bookings.png) |
| **Admin Event Console** | ![Admin Console](docs/screenshots/admin-console.png) |

---

## Test Report

All automated unit, integration, concurrency, component, lint, and build checks pass locally:

### Backend (`cd backend && pytest -v` & `ruff check .`)

```text
======================== 73 passed, 1 warning in 9.39s ========================
All checks passed!
```

- Covers domain validation, Argon2 + JWT RBAC, admin CRUD, upcoming sorting/search, `total_price` snapshot immutability, multi-threaded concurrent booking oversell prevention (`2` succeed / `3` conflict out of `5` workers), multi-threaded concurrent single-cancellation safety (`1` succeeds / `4` conflict out of `5` workers), signed QR pass verification, analytics/CSV safety, and Tixie grounded concierge + RBAC.
- Warning is `StarletteDeprecationWarning` from Starlette's `TestClient` using `httpx`.

### Frontend (`cd frontend && npm test`, `npm run lint`, `npm run build`)

```text
 Test Files  6 passed (6)
      Tests  20 passed (20)
   Duration  5.49s

Found 4 warnings and 0 errors. (oxlint)
✓ built in 926ms (tsc -b && vite build)
```

---

## My AI Usage

- **Tools Used**: **Gemini** (Principal Architect for system specification, ADR trade-offs, vertical slice planning, and adversarial review) and **Antigravity IDE** (bounded TDD Executor executing strict Red → Green → Refactor slices).
- **Workflow & Ownership**: Work was structured into 10 atomic vertical slices governed by [`.agent/rules/craftsperson.md`](.agent/rules/craftsperson.md) and [`.agent/workflows/tdd-slice.md`](.agent/workflows/tdd-slice.md). Every slice began with failing tests committed with `test:`, followed by minimal passing code (`feat:`) and design refinements (`refactor:`), with human review gating `git push` and verifying every architectural boundary.
- **Reflection**: AI accelerated repetitive test scaffolding, i18n dictionary generation across `en`/`hi`/`gu`/`es`, and Tailwind UI wiring, while strict anti-bloat constraints (150-line file cap, zero framework imports in `domain/`, atomic SQL updates instead of application locks) prevented over-engineering and ensured real SQLite/PostgreSQL concurrency correctness.
- **Prompt & Session Logs**: Unedited AI conversation transcripts and prompt notes are preserved in [`prompts/`](prompts/README.md).

---

## Live Deployment

- **Backend API**: _Pending deployment (configure `DATABASE_URL`, `JWT_SECRET_KEY`, and `CORS_ORIGINS` on target host)_
- **Frontend SPA**: _Pending deployment (configure `VITE_API_BASE_URL` on target host)_
