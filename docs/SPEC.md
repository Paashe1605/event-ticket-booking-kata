# System Specification: Event Ticket Booking System

## 1. Overview & Architecture
Full-stack RESTful Event Ticket Booking System built with strict Test-Driven Development (TDD), Ports & Adapters (Clean Architecture), and concurrency-safe database operations.
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, JWT (PyJWT), Argon2 (`pwdlib`), SQLite (local file-backed) / PostgreSQL (production).
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Vitest + React Testing Library.

## 2. Domain Entities

### User
- `id`: UUID / Integer primary key
- `name`: string (required, 1–120 chars)
- `email`: string (unique, normalized lowercase, valid email)
- `password_hash`: Argon2 hash (never exposed in responses)
- `role`: enum (`USER` | `ADMIN`), defaults to `USER`
- `created_at`: UTC timestamp

### Event
- `id`: UUID / Integer primary key
- `event_code`: string (unique, trimmed uppercase, e.g., `CONF-2026-01`)
- `name`: string (required)
- `venue`: string (required)
- `category`: string (e.g., `concert`, `conference`, `sports`, `theatre`)
- `event_datetime`: ISO-8601 UTC timestamp
- `ticket_price`: Decimal / Numeric(10, 2) (>= 0)
- `seats_available`: Integer (>= 0)

### Booking
- `id`: UUID / Integer primary key
- `user_id`: FK -> User
- `event_id`: FK -> Event
- `tickets`: Integer (>= 1)
- `total_price`: Decimal / Numeric(10, 2) (snapshot: `event.ticket_price * tickets` at booking time)
- `booked_at`: UTC timestamp
- `status`: enum (`confirmed` | `cancelled`)

## 3. REST API Contract

### Authentication (Public)
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`, optional `role` restricted/defaulted to `USER`). Reject duplicate email (`409`).
- `POST /api/auth/login` — Authenticate credentials and return JWT `access_token` + user summary (`401` on invalid credentials).

### Events (JWT Protected)
- `POST /api/events` — **Admin only** (`403` for non-admin). Create a new event. Reject duplicate `event_code` (`409`).
- `GET /api/events` — List all **upcoming** events (`event_datetime > now`), sorted ascending by `event_datetime`, with pagination (`limit`, `offset`).
- `GET /api/events/search` — Filter events by optional query params: `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price`.
- `PUT /api/events/:id` — **Admin only**. Update event details. Reject if updated `event_code` conflicts with another event (`409`).
- `DELETE /api/events/:id` — **Admin only**. Delete an event (`404` if not found).

### Bookings & Capacity (JWT Protected)
- `POST /api/events/:id/book` — Request `{ "tickets": <int> }`. Atomically decrements `seats_available` and creates a `confirmed` booking with price snapshot.
- `POST /api/events/:id/add-seats` — **Admin only**. Request `{ "seats": <int> }` (`>= 1`). Atomically increments `seats_available`.
- `GET /api/bookings/me` — Return the authenticated user's bookings (newest first), including event details.
- `POST /api/bookings/:id/cancel` — Cancel a booking. Returns tickets to `seats_available` atomically.

## 4. Mandatory Business Rules (100% Test Coverage Required)
1. **Unique Event Code**: No two events may share an `event_code`. Creating or updating an event to an existing code returns `409 Conflict` with a clear error message.
2. **Ticket Count Validation**: `tickets` must be a whole integer `>= 1` and `<= seats_available`. Invalid counts return `400`/`422` (or `409` for insufficient seats) and **must never mutate `seats_available`**.
3. **No Past Events**: Booking an event where `event_datetime <= current_utc_time` is rejected (`400 Bad Request`).
4. **Booking Record Snapshot**: Every booking persists `user_id`, `event_id`, `tickets`, `total_price` (`ticket_price_at_booking * tickets`), `booked_at`, and `status` (`confirmed`). Subsequent event price edits must not alter existing bookings.
5. **Cancellation Integrity**:
   - Only the user who created the booking can cancel it (`403 Forbidden` otherwise).
   - Only allowed **before** `event_datetime` (`400 Bad Request` once started/passed).
   - Marks status `cancelled` and atomically restores `tickets` to `seats_available`.
   - A booking **cannot be cancelled twice** (`409 Conflict`).
6. **Concurrency Safety**: Simultaneous booking requests for the last remaining seats must never oversell (`seats_available` must never go negative).

## 5. Frontend SPA Requirements
- **Auth**: Registration and Login screens with clear inline validation and persistent JWT session.
- **Upcoming Events Dashboard**: Displays upcoming events with mono-aesthetic cards, live seat availability badge, and Search/Filter bar (name, venue, category, date range, price range).
- **Booking Flow**: "Book" action allowing ticket quantity selection; button is **disabled** with clear reason label if sold out (`seats_available === 0`) or event has already started.
- **My Bookings**: Lists user's bookings with status badge, snapshot total price, and "Cancel" button enabled only on `confirmed` upcoming bookings.
- **Admin Console** (visible to `ADMIN` role only): Clean forms to create, edit, delete events, and add seats.
- **Enterprise UX Polish**: Monochrome high-contrast aesthetic + vibrant emerald highlight accent, Light/Dark theme toggle, responsive layout (desktop/laptop/mobile), and lightweight i18n (`en`, `hi`, `gu`, `es`).