# Placement Tracker

A full-stack MERN app that helps students manage campus-placement and internship applications in one place: which companies they've applied to, what stage each is in, how each application progressed, and which deadlines are coming up.

> Built as the practical assessment for the Software Developer Intern role at Frigga Cloud.

## The problem

During placement season a student juggles dozens of companies, each with its own application deadline, online assessment and interview rounds. These usually live in scattered notes, chats and spreadsheets, so deadlines get missed and it's hard to see where things stand. This app gives each student a private tracker with a clear pipeline view and deadline reminders.

## Features

- **Accounts:** register / login with JWT authentication; passwords hashed with bcrypt; every user sees only their own data.
- **Application CRUD:** company, role, status, location, CTC (LPA), job link, deadline, applied date, notes.
- **Pipeline statuses:** Wishlist → Applied → Online Assessment → Interview → Offer / Rejected, changeable inline from the table.
- **Status history:** every status change is timestamped, and a **History** view on each row shows how the application progressed.
- **Dashboard summary:** counts per status (click a tile to filter), upcoming deadlines (next 7 days) and an overdue counter.
- **Search, filter, sort, pagination:** search by company/role/location; sort by newest, deadline (undated last) or company.
- **Timezone-aware deadlines:** "today", "overdue" and "upcoming" are calculated from the user's local calendar date, not the server's UTC date.
- **Validation & error handling:** server-side validation with field-level messages shown in the form; one consistent JSON error shape; friendly handling of network failures and expired sessions.

## Screenshots

![Dashboard overview](docs/screenshots/dashboard-overview.png)
![Dashboard with applications](docs/screenshots/dashboard-with-applications.png)

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB + Mongoose |
| Backend | Node.js, Express.js, JWT, bcryptjs, zod (validation), helmet, cors, express-rate-limit |
| Frontend | React 18, React Router, Vite |
| Testing | Jest, Supertest, mongodb-memory-server |

## Architecture

```
┌────────────────────┐   /api (JSON + JWT)   ┌──────────────────────────────┐      ┌──────────────┐
│  React (Vite)      │ ───────────────────▶ │  Express API                  │ ───▶ │ MongoDB      │
│  pages/components  │ ◀─────────────────── │  routes → middleware →        │ ◀─── │ users        │
│  hooks, AuthContext│                       │  controllers → models         │      │ applications │
└────────────────────┘                       └──────────────────────────────┘      └──────────────┘
```

```
placement-tracker/
├── client/                 React app
│   └── src/
│       ├── api.js          fetch wrapper (token, error shape)
│       ├── utils.js        status list, date helpers (local-date logic)
│       ├── context/        AuthContext (session state)
│       ├── hooks/          useApplications (list, stats, filters, pagination state)
│       ├── pages/          AuthPage, Dashboard
│       └── components/     StatsBar, Filters, ApplicationTable, ApplicationForm, HistoryModal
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
- **Deadlines are date-only values** stored at UTC midnight. The client sends its local date as `today` when asking for stats, so the overdue/upcoming logic matches what the user sees, in any timezone.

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
| GET | `/api/applications/stats` | Counts per status, upcoming deadlines, overdue count. Optional `today=YYYY-MM-DD` (the caller's local date; defaults to the UTC date; invalid dates return 400) |
| GET | `/api/health` | Health check |

Error example (`400`): `{ "success": false, "message": "Validation failed", "details": [{ "field": "company", "message": "Company is required" }] }`

## Setup & installation

**Prerequisites:** Node.js 18+ and a MongoDB instance (local, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster).

```bash
git clone https://github.com/SangameshDevani/placement-tracker.git
cd placement-tracker

# Backend
cd server
npm install
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET (Windows: copy .env.example .env)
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

Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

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

34 tests in 2 suites (Jest + Supertest) against an in-memory MongoDB (downloaded on first run, so it needs internet access). To use an existing MongoDB instead, set `TEST_MONGO_URI` to a **throwaway** database (collections are emptied between tests):

```bash
TEST_MONGO_URI=mongodb://127.0.0.1:27017/placement-test npm test
```

What is covered: registration/login (hashing, duplicates, email normalisation, generic login failure message), token checks, application CRUD, validation errors and field details, empty-value clearing, status-history logging, rejection of invalid PATCH data, double-delete and out-of-range pages, ownership isolation between users, search/filter/sort/pagination (including regex-metacharacter input), stats calculations, the deadline boundary at 00:15 IST (fake timers) and `today` validation, and 404/malformed-JSON handling.

The frontend is verified by building (`cd client && npm run build`) and by the manual checklist below.

### Manual test checklist

- [ ] Register with invalid data: inline field errors appear
- [ ] Register, log out, log in again: session works; refresh keeps you signed in
- [ ] Add an application with only company + role: appears under Wishlist
- [ ] Add one with an invalid URL: error shown under the field
- [ ] Change status from the table: tile counts update
- [ ] Open History after two status changes: three entries with dates and times
- [ ] Edit, clear the deadline, save: deadline shows "—"
- [ ] Deadlines of today / tomorrow / yesterday are labelled correctly; stats request carries `?today=`
- [ ] Search, filter by status, sort by deadline: undated items last
- [ ] Delete the last item on page 2: returns to page 1
- [ ] Stop the API: friendly "cannot reach the server" message

## AI development experience

**Code0 (VS Code extension).** I used Code0 on five development tasks: understanding the codebase, building a feature, extending tests, diagnosing and fixing a bug, and refactoring. Its workflow is plan, then approve, then implement, with each plan on its own Git branch, so I reviewed every plan before approval, read the resulting diff, ran the tests and the app, and merged each change into `main` as a separate commit. It needs the folder opened as a Git repository before it can see the code.

**Other tools.** The initial project scaffold (server, client and first test suite) was drafted with Claude (Anthropic) from my chosen idea. I ran it, reviewed it, and then extended it using Code0 as described below.

### Tasks where I used Code0

| # | Task | What I asked Code0 | What it produced | What I verified independently | Outcome |
|---|---|---|---|---|---|
| 1 | Understand the status-update flow | Trace what happens when the status dropdown changes, from the click to the database, listing files and functions | A 57-step trace through `ApplicationTable`, `Dashboard`, `api.js`, the route middleware, the controller, the model and the refresh | Compared it with the real files and middleware order (`protect` → `validateObjectId` → `validate` → `update`); it left out helmet/cors and cut off before the error handler | A confirmed map of the request flow that I can explain |
| 2 | Status history view | Add a per-application History view using the existing `statusHistory` data, no new endpoints, in its own component with id-only selection state | A plan first, then a `HistoryModal` component, a History button in the table and styles | Reviewed the plan before approving, read the diff, ran the client build and the server tests (all passing), and tried the modal after changing statuses | Users can see how each application moved through the pipeline |
| 3 | Edge-case API tests | Find untested API edge cases and add the most valuable tests | A gap analysis and three tests: invalid PATCH data, deleting twice (204 then 404), and a page beyond the last | Ran the suite (32 passing); broke the controller on purpose to check the tests fail; noted that Mongoose also rejects invalid PATCH data, so that case is guarded by two layers | Test count went from 29 to 32 |
| 4 | Timezone bug in deadlines | Find off-by-one-day cases in overdue/upcoming for a user in IST | Correct diagnosis (wrong "today" between 00:00 and 05:29 IST) but a first fix that hard-coded a +330 minute IST offset; after I steered it, a fake-timer test plus a fix using the browser's local date and a validated `today` parameter | Rejected the hard-coded offset because it only works for IST. Ran the new tests with the fix stashed: 2 of 34 failed (overdue 0 instead of 1; invalid date returned 200). With the fix: 34 of 34 pass. Checked the labels in the UI | Deadline labels are correct in any timezone |
| 5 | Refactor `Dashboard` | Extract list, stats, filter and pagination logic into a `useApplications` hook without changing behaviour | A `useApplications` hook and a slimmer `Dashboard.jsx` | The refactor had been branched before the timezone fix, so the rebase conflicted and the hook called `api.stats()` without `today`, which would have silently brought the bug back (build and tests still passed). I resolved the conflict, restored the `today` argument in the hook, kept Code0's working files out of the repo, and re-ran the manual checklist | A smaller `Dashboard.jsx` with behaviour preserved |

### What I learned

- Code0 gave good plans and diffs, but I had to check them: its first fix for the timezone bug only worked for one timezone, and a refactor it built on stale code dropped a parameter while the build and tests stayed green.
- A test is only useful if it can fail, so I ran the new tests against the broken code before trusting them.
- Reviewing the plan before approval caught issues earlier than reviewing the code afterwards.

## Known limitations

- No password reset or email verification.
- JWT is stored in `localStorage` (simple, but exposed to XSS; httpOnly cookies would be stronger).
- Deadlines are date-only. If a client doesn't send `today`, the server falls back to the UTC date.
- Search uses a case-insensitive regex, which is fine at this scale but would need a text index for large collections.
- No frontend automated tests yet (manual checklist above).
- Rate limiting is per-IP and in-memory (not shared across multiple server instances).

## Possible next steps

Kanban board view, email/calendar reminders for deadlines, file attachments (resume versions), React component tests, and Docker Compose for one-command setup.
