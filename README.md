# Placement Tracker

A full-stack MERN app that helps students manage campus-placement and internship applications in one place: which companies they've applied to, what stage each is in, and which deadlines are coming up.

> Built as the practical assessment for the Software Developer Intern role at Frigga Cloud.

## The problem

During placement season a student juggles dozens of companies, each with its own application deadline, online assessment and interview rounds. These usually live in scattered notes, chats and spreadsheets, so deadlines get missed and it's hard to see where things stand. This app gives each student a private tracker with a clear pipeline view and deadline reminders.

## Features

- **Accounts**: register / login with JWT authentication; passwords hashed with bcrypt; every user sees only their own data.
- **Application CRUD**: company, role, status, location, CTC (LPA), job link, deadline, applied date, notes.
- **Pipeline statuses**: Wishlist → Applied → Online Assessment → Interview → Offer / Rejected, changeable inline from the table.
- **Status history**: every status change is timestamped on the record.
- **Dashboard summary**: counts per status (click a tile to filter), upcoming deadlines (next 7 days) and an overdue counter.
- **Search, filter, sort, pagination**: search by company/role/location; sort by newest, deadline (undated last) or company.
- **Validation & error handling**: server-side validation with field-level messages shown in the form; consistent JSON error shape; friendly handling of network failures and expired sessions.

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB + Mongoose |
| Backend | Node.js, Express.js, JWT, bcryptjs, zod (validation), helmet, cors, express-rate-limit |
| Frontend | React 18, React Router, Vite |
| Testing | Jest, Supertest, mongodb-memory-server |

## Architecture

```
┌────────────────────┐   /api (JSON + JWT)   ┌──────────────────────────────┐      ┌──────────┐
│  React (Vite)      │ ───────────────────▶ │  Express API                  │ ───▶ │ MongoDB  │
│  pages/components  │ ◀─────────────────── │  routes → middleware →        │ ◀─── │ users    │
│  AuthContext, api.js│                      │  controllers → models         │      │ applications
└────────────────────┘                       └──────────────────────────────┘      └──────────┘
```

```
placement-tracker/
├── client/                 React app
│   └── src/
│       ├── api.js          fetch wrapper (token, error shape)
│       ├── context/        AuthContext (session state)
│       ├── pages/          AuthPage, Dashboard
│       └── components/     StatsBar, Filters, ApplicationTable, ApplicationForm
└── server/
    ├── src/
    │   ├── app.js          Express app (middleware + routes), exported for tests
    │   ├── server.js       DB connection + app.listen
    │   ├── routes/         URL → middleware chain → controller
    │   ├── middleware/     auth (JWT), validate (zod), errorHandler
    │   ├── validators/     zod schemas for request bodies/queries
    │   ├── controllers/    request handling / business logic
    │   ├── models/         Mongoose schemas (User, Application)
    │   └── utils/          ApiError, asyncHandler, constants
    └── tests/              Jest + Supertest API tests
```

Request flow: `route → protect (JWT) → validate (zod) → controller → Mongoose → errorHandler`.

Key design decisions:

- **Ownership enforced in every query** (`{ _id, user: req.user._id }`), so another user's record returns 404 rather than leaking.
- **Validation at the boundary** with zod; unknown/protected keys (`user`, `statusHistory`) are stripped so clients can't mass-assign them.
- **Single error shape** (`{ success: false, message, details? }`) produced by one error-handling middleware.
- **Empty form values** (`""`) are treated as "no value" so users can clear optional fields.

## API reference

All `/api/applications` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account → `{ token, user }` |
| POST | `/api/auth/login` | Sign in → `{ token, user }` |
| GET | `/api/auth/me` | Current user |
| GET | `/api/applications` | List. Query: `status`, `q`, `sort` (`newest`\|`deadline`\|`company`), `page`, `limit` |
| POST | `/api/applications` | Create |
| GET | `/api/applications/:id` | Read one |
| PATCH | `/api/applications/:id` | Partial update (status changes are logged) |
| DELETE | `/api/applications/:id` | Delete (204) |
| GET | `/api/applications/stats` | Counts per status, upcoming deadlines, overdue count |
| GET | `/api/health` | Health check |

Error example (`400`): `{ "success": false, "message": "Validation failed", "details": [{ "field": "company", "message": "Company is required" }] }`

## Setup & installation

**Prerequisites:** Node.js 18+ and a MongoDB instance (local, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster).

```bash
git clone <your-repo-url>
cd placement-tracker

# Backend
cd server
npm install
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
cd ..

# Frontend
cd client
npm install
```

`server/.env`:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/placement-tracker
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

## Running the application

Use two terminals:

```bash
# Terminal 1: API on http://localhost:5000
cd server && npm run dev

# Terminal 2: UI on http://localhost:5173 (proxies /api to the server)
cd client && npm run dev
```

Optional demo data (creates `demo@example.com` / `password123` with sample applications):

```bash
cd server && npm run seed
```

## Testing

```bash
cd server
npm test
```

The suite uses Jest + Supertest against an in-memory MongoDB (downloaded on first run, so it needs internet access). To use an existing MongoDB instead, set `TEST_MONGO_URI` to a **throwaway** database (collections are emptied between tests):

```bash
TEST_MONGO_URI=mongodb://127.0.0.1:27017/placement-test npm test
```

What is covered: registration/login (hashing, duplicates, normalisation, generic login failure message), token checks, application CRUD, validation errors and field details, empty-value clearing, status-history logging, ownership isolation between users, search/filter/sort/pagination (including regex-metacharacter input), stats calculations and 404/malformed-JSON handling.

Frontend verification was done manually (see "Manual test checklist" below).

### Manual test checklist

- [ ] Register with invalid data → inline field errors appear
- [ ] Register, log out, log in again → session works; refresh keeps you signed in
- [ ] Add an application with only company + role → appears under Wishlist
- [ ] Add one with an invalid URL → error shown under the field
- [ ] Change status from the table → tile counts update
- [ ] Edit, clear the deadline, save → deadline shows "—"
- [ ] Search, filter by status, sort by deadline → undated items last
- [ ] Delete the last item on page 2 → returns to page 1
- [ ] Stop the API → friendly "cannot reach the server" message

## Screenshots

> TODO: add screenshots to `docs/screenshots/` and link them here (login, dashboard, add/edit form, filters).

## AI development experience (Code0)

> **TODO: replace this section with your own experience.** Write only what you actually did in the Code0 extension; reviewers will ask follow-up questions about it.

How I used Code0 in this project: _(2–3 sentences: which parts of the workflow, e.g. understanding the codebase, generating components, debugging, refactoring, writing tests.)_

### Tasks where I used Code0

For each of 3–5 tasks, fill in this table:

| # | Task | Prompt / what I asked Code0 | What Code0 produced / how it helped | What I verified independently | Final outcome |
|---|---|---|---|---|---|
| 1 | _e.g. Pagination + sort query_ | | | | |
| 2 | _e.g. Debugging a bug_ | | | | |
| 3 | _e.g. Writing API tests_ | | | | |

Reflection (optional): _what Code0 got wrong or needed correcting, and what I changed._

## Known limitations

- No password reset or email verification.
- JWT is stored in `localStorage` (simple, but exposed to XSS; httpOnly cookies would be stronger).
- Deadlines are date-only and compared in UTC, so "today" can differ by a few hours for users far from UTC.
- Status history is recorded but not yet shown in the UI.
- Search uses a case-insensitive regex, which is fine at this scale but would need a text index for large collections.
- No frontend automated tests yet (manual checklist above).
- Rate limiting is per-IP and in-memory (not shared across multiple server instances).

## Possible next steps

Kanban board view, status-history timeline, email/calendar reminders for deadlines, file attachments (resume versions), and Docker Compose for one-command setup.
