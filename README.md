# Stub: Event Ticket Booking

Stub is a full-stack ticket booking app built as a **test-driven development kata**. Visitors browse upcoming
events, search and filter them, and book tickets. Admins manage events from a "Backstage" screen.

- **Backend:** Node.js, TypeScript, Express 5, Prisma ORM, PostgreSQL (SQLite for local dev and tests), JWT + bcrypt, Zod, Jest + Supertest
- **Frontend:** React 18 (Vite + TypeScript), Tailwind CSS 4, React Router, Vitest + React Testing Library
- **Architecture:** routes → controllers → services → repositories, with dependency inversion between services and the database

![Home](docs/screenshots/01-home.png)

---

## Quick start (localhost)

You need **Node.js 20 or newer** (built and tested on Node 22). Nothing else: local development uses a SQLite file and seeds itself.

```bash
npm run setup     # installs root, backend and frontend dependencies
npm run dev       # starts the API (port 4000) and the website (port 5173)
```

Then open **http://localhost:5173**

| Role  | Email            | Password     |
|-------|------------------|--------------|
| Admin | admin@stub.test  | Admin@1234   |
| User  | demo@stub.test   | Demo@1234    |

The first start creates `backend/dev.db` and fills it with demo events and bookings. Delete that file to reset.
Anyone can register through the app, but only as a normal `USER`; the admin account exists only because the seed creates it.

### Other ways to run it

| Goal | Command | Opens at |
|------|---------|----------|
| Production-style, one server (API + built site) | `npm start` | http://localhost:4000 |
| Everything in Docker with PostgreSQL | `JWT_SECRET=$(openssl rand -hex 32) docker compose up --build` | http://localhost:4000 |

> If `npm run setup` fails while installing `better-sqlite3` or `bcrypt`, your platform has no prebuilt binary
> for your Node version. Install a current Node LTS, or install the C++ build tools for your OS.

### Using PostgreSQL without Docker

```bash
# backend/.env
DATABASE_URL=postgresql://user:password@localhost:5432/stub
JWT_SECRET=a-long-random-string
```

Then `npm run dev` as usual. The backend picks the database from the URL. Tables are created on start-up.

---

## Features

**Backend API** (all errors share the shape `{ "error": { "code", "message", "details?" } }`)

| Method | Path | Who | Purpose |
|--------|------|-----|---------|
| POST | `/api/auth/register` | public | Create a `USER` account, returns a JWT |
| POST | `/api/auth/login` | public | Log in, returns a JWT |
| GET | `/api/auth/me` | user | Current profile |
| GET | `/api/events` | public | Upcoming events, soonest first |
| GET | `/api/events/search` | public | Filter by `name`, `venue`, `category`, `q` (free text), `from`/`to` (date range), `minPrice`/`maxPrice`, `includePast` |
| POST | `/api/events` | admin | Create an event (unique `eventCode`) |
| PUT | `/api/events/:id` | admin | Update an event |
| DELETE | `/api/events/:id` | admin | Delete an event (blocked while confirmed bookings exist) |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": n }` adds to seats on sale and capacity |
| GET | `/api/admin/events` | admin | Every event, including past ones |
| POST | `/api/events/:id/book` | user | `{ "tickets": n }` |
| GET | `/api/bookings/me` | user | My bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancel and return the seats |

**Business rules, all enforced and tested**

- Event codes are unique (stored upper-case); adding or updating with a taken code returns `409 EVENT_CODE_TAKEN` with a clear message.
- `tickets` must be a real integer ≥ 1 (so `"2"`, `1.5`, `0`, `null` are all rejected with `400`) and ≤ the seats left (`409 INSUFFICIENT_SEATS`, "Only 3 seats left"). Seats never change on a rejected request.
- Past (or already started) events cannot be booked. An event counts as started from its exact start time.
- A booking stores user, event, tickets, `totalPrice` (price at booking time × tickets), `bookedAt` and `status` (`CONFIRMED` / `CANCELLED`). Changing the price later does not change existing bookings.
- Only the owner can cancel (not even an admin), only before the event starts, cancelling returns the seats, and a booking cannot be cancelled twice.
- Roles can never be chosen by the caller: registration always creates a `USER`.

**Preventing overselling.** Booking runs in one database transaction, and the seat decrement is a single conditional
statement (`UPDATE … WHERE seatsAvailable >= tickets`). The database checks and decrements together, so two requests
can never both take the last seats. Cancelling uses the same idea (`UPDATE … WHERE status = 'CONFIRMED'`), so two
simultaneous cancels return the seats once.

**Frontend**

- Register / Login, Home with search, category chips, date and price filters, Book modal with ticket stepper, My Bookings (Cancel only when allowed), and Admin Backstage (add, edit, delete, add seats).
- "Stub" design system: ticket-stub cards with a perforated edge and the price on the stub, seats-left meter, category-coloured tags, skeleton loaders, friendly empty and error states, toasts, and a small confetti burst on a successful booking (hidden when the visitor prefers reduced motion).
- Responsive from phone to desktop. Accessible: labelled inputs, inline error messages tied to fields, a skip link, focus trapped in dialogs, `aria-pressed` filter chips, a meter role for seats left, and visible focus rings.

| Login | Book modal |
|-------|------------|
| ![Login](docs/screenshots/02-login.png) | ![Book modal](docs/screenshots/03-book-modal.png) |

| My bookings | Backstage |
|-------------|-----------|
| ![My bookings](docs/screenshots/05-my-bookings.png) | ![Backstage](docs/screenshots/06-backstage.png) |

| Confetti on booking | Mobile |
|---------------------|--------|
| ![Confetti](docs/screenshots/04-confetti.png) | <img src="docs/screenshots/07-home-mobile.png" width="260" alt="Mobile home"> |

The original design mock-ups are kept in [`docs/design`](docs/design).

---

## Project structure

```
stub-ticketing/
├── backend/
│   ├── prisma/schema.template.prisma   # data model (provider filled in for SQLite or PostgreSQL)
│   ├── src/
│   │   ├── app.ts                      # composition root: wires repositories → services → controllers → routes
│   │   ├── routes/  controllers/       # HTTP only: parse, call a service, send a response
│   │   ├── services/                   # business rules (auth, events, bookings, tokens)
│   │   ├── repositories/               # interfaces + Prisma implementations; the only code that talks to the database
│   │   ├── middleware/                 # requireAuth, requireRole, error handler
│   │   ├── schemas/                    # Zod validation
│   │   ├── errors/                     # AppError and subclasses, one per rule
│   │   └── db/                         # SQL schema, seed, config
│   └── tests/   unit/  integration/  helpers/
├── frontend/
│   └── src/  api/  components/  context/  lib/  pages/  styles/  test/
├── docs/        screenshots and design mock-ups
├── prompts/     AI chat exports (see "My AI Usage")
├── Dockerfile  docker-compose.yml
└── package.json                        # root scripts
```

**SOLID in practice**

- *Single responsibility:* controllers only translate HTTP; services hold rules; repositories hold queries; a `TokenService` owns JWTs.
- *Dependency inversion:* services depend on repository interfaces (`UserRepository`, `EventRepository`, `BookingRepository`) and an injected clock, so rules are unit-tested with fakes and the app is wired once in `app.ts`.
- *Open/closed:* adding a rule means adding a service method or an error class, not editing unrelated code.

### Decisions worth knowing about

- **Tables are created from plain SQL, not `prisma migrate`.** In the environment this was built in, Prisma's native engine downloads were blocked, so the app uses Prisma's engine-free client with driver adapters (`better-sqlite3` and `pg`), and `src/db/schema.ts` holds idempotent `CREATE TABLE IF NOT EXISTS` statements for both databases. It runs on start-up. Prisma is still the only way application code reads and writes data. For a larger project you would switch to Prisma migrations.
- **Roles, categories and statuses are strings** validated by Zod, because SQLite has no enums and one model has to work on both databases.
- **Prices are whole rupees** (`Int`), avoiding floating-point money errors. Event times are stored as UTC and shown in the visitor's own time zone.
- **Vermilion has two shades.** The brand `#E4572E` is used for accents; buttons and small text use a deeper `#C8431F` because white on `#E4572E` is only about 3.6:1, below the WCAG AA 4.5:1 requirement.
- **Deleting an event with confirmed bookings is refused** (`409`) rather than silently destroying people's bookings.
- **Not included (out of scope for the kata):** payments, e-mail confirmations, rate limiting on login, refresh tokens. The JWT is kept in `localStorage`, which is simple but exposed to XSS; httpOnly cookies would be the next step.

---

## Test report

```bash
npm test             # backend + frontend
npm run test:cov     # with coverage (HTML reports in backend/coverage and frontend/coverage)
npm run test:pg      # the backend suite against a real PostgreSQL server
```

| Suite | Tests | Statements | Branches | Functions | Lines |
|-------|-------|-----------|----------|-----------|-------|
| Backend (Jest + Supertest) | 110 | 95.0% | 79.6% | 98.3% | 96.3% |
| Frontend (Vitest + RTL) | 106 | 99.0% | 89.1% | 91.0% | 99.0% |

Backend integration tests run the real Express app against a real database (a throw-away SQLite file per test file, or a throw-away
PostgreSQL database with `test:pg`). The same 110 backend tests passed on **both SQLite and PostgreSQL 16**.

**Overselling tests.** `tests/integration/bookings.http.test.ts` fires 20 simultaneous single-ticket bookings at an event with 5 seats and requires exactly 5 to succeed
and 15 to be rejected, then checks that seats left plus confirmed tickets equals capacity. A second test makes groups of 3 compete for 10 seats. As a
check that these tests really catch the bug, the booking repository was temporarily replaced with a naive read-then-write version: all 20 bookings succeeded and the tests failed. The real implementation was then restored.
Other concurrency tests cover simultaneous sign-ups with the same email, simultaneous cancels, and simultaneous add-seats.

### TDD history

Each feature has a failing-test commit followed by the commit that makes it pass (`git log --oneline` shows the sequence).

| Step | Red | Green | Refactor |
|------|-----|-------|----------|
| Auth service (register, login, JWT) | `test(auth): add failing unit tests…` | `feat(auth): implement register, login and JWT token service` | `refactor(auth): extract normalizeEmail helper…` |
| Auth HTTP + middleware | `test(auth): add failing HTTP tests…` | `feat(auth): add register/login/me routes…` | |
| Events (create, list, search, update, delete) | `test(events): …` | `feat(events): …` | |
| Bookings, add-seats, cancel, concurrency | `test(bookings): …` | `feat(bookings): …` | `refactor(bookings): share toEventSummary…` |
| Seeding + serving the built site | `test(deploy): …` | `feat(deploy): …` | |
| Config defaults | `test(config): …` | `feat(config): …` | |
| Frontend logic and components | `test(frontend): add failing tests for formatting…` | `feat(frontend): add formatting, seat rules…` | |
| Frontend pages | `test(frontend): add failing tests for auth…` | `feat(frontend): add auth, route guards…` | |

Honest notes on the history: some steps are grouped into one Red/Green pair rather than one per tiny behaviour, the API client was written
before its tests (so those tests passed immediately), and the add-seats service method was written alongside the events step with its route and tests coming in the bookings step.
After the pages were green, a visual review against the design mock-ups led to the `fix(frontend)` commit.

---

## My AI Usage

**Tools used:** Claude (Anthropic), in a chat interface with a code sandbox, as a pair-programming partner. Commits where it helped carry a
`Co-authored-by: Claude <AI@users.noreply.github.com>` trailer.

**How the AI was used (what the history shows)**

- Proposing the folder structure and ordered TDD steps before any code.
- Writing failing tests first, then the minimum code to pass, then small refactors, committing each stage with Conventional Commit messages.
- Reading the provided design mock-ups and building the interface from them, then screenshotting the running app in a real browser and fixing layout problems it found (a clipped actions column, a stamp covering text, wrapping table cells).
- Checking its own work: running the suites on SQLite and on PostgreSQL, breaking the booking code on purpose to prove the concurrency test fails, and starting the app from a fresh clone to confirm the setup steps work.

**Things I should verify myself:** the Docker files (`Dockerfile`, `docker-compose.yml`) were written but not run, because Docker was not available where this was built.

**My reflection** (to be written in my own words before submitting):

> _TODO: What did the AI do well? Where did I have to correct or push back on it? What did I learn about TDD,
> concurrency, or reviewing AI-written code? What would I do differently next time?_

The unedited chat exports belong in [`prompts/`](prompts/).
