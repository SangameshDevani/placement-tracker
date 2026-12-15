# Walkthrough: how everything works (for your own prep)

Not part of the submission. Read this so you can explain every file in the review. The evaluators say code you can't explain won't count.

## 1. Follow one request end to end: "change status to Interview"

1. **Client**: `ApplicationTable` `<select>` → `Dashboard.handleStatusChange` → `api.updateApplication(id, { status })` in `client/src/api.js`. That wrapper adds `Authorization: Bearer <token>` from `localStorage` and calls `PATCH /api/applications/:id`.
2. **Server entry**: `app.js` mounts `/api/applications` → `routes/applicationRoutes.js`.
3. **Middleware chain** for `PATCH /:id`: `protect` → `validateObjectId` → `validate(updateApplicationSchema)` → `ctrl.update`.
   - `protect` (`middleware/auth.js`): reads the Bearer token, `jwt.verify` with `JWT_SECRET`, loads the user, sets `req.user`. Any failure → 401.
   - `validateObjectId`: regex for 24 hex characters, so garbage ids return 400, not a database cast error.
   - `validate`: zod parses `req.body`. Unknown keys are stripped, `""` becomes `null`, dates/numbers are coerced. On failure it throws a 400 with `details: [{field, message}]`.
4. **Controller** (`controllers/applicationController.js` → `update`): `findOwned` queries `{ _id, user: req.user._id }`, so someone else's id gives 404. It applies the body, pushes to `statusHistory` only if the status actually changed, then `save()` (Mongoose validators run again).
5. **Response**: `{ data: doc }`. If anything throws, `asyncHandler` forwards it to `middleware/errorHandler.js`, which maps it to `{ success: false, message, details? }`.
6. **Client**: `Dashboard.refresh()` reloads the list and stats.

## 2. File-by-file

### Server

| File | What it does | Why |
|---|---|---|
| `app.js` | Builds the Express app (helmet, cors, JSON parser, routes, 404, error handler) and exports it | Separate from `server.js` so tests can import the app without starting a port |
| `server.js` | Loads env, connects to Mongo, listens | Fails fast if `MONGO_URI`/`JWT_SECRET` is missing |
| `models/User.js` | Schema; `pre('save')` hashes the password with bcrypt; `comparePassword`; `select:false` on password; `toJSON` strips it | Passwords never stored or returned in plaintext |
| `models/Application.js` | Schema with enum status, `statusHistory` subdocs, indexes on `(user,status)` and `(user,deadline)` | Indexes match the filters and sorts used by the list endpoint |
| `validators/*.js` | zod schemas | One place to define what a valid request is |
| `middleware/validate.js` | Runs a schema against body or query | Keeps controllers free of validation code |
| `middleware/auth.js` | JWT guard | |
| `middleware/errorHandler.js` | Maps Mongoose, duplicate-key, JWT and JSON-parse errors to clean responses; hides 500 internals | Consistent API errors |
| `controllers/authController.js` | register / login / me | Login returns the same message for unknown email and wrong password (no account enumeration) |
| `controllers/applicationController.js` | list, create, getOne, update, remove, stats | See section 3 |
| `routes/*.js` | Wire URLs to middleware + controllers; rate limit on auth | `/stats` is declared before `/:id` so it isn't read as an id |
| `utils/*` | `ApiError`, `asyncHandler`, shared constants | |
| `seed.js` | Demo user and data | For screenshots |

### Client

| File | What it does |
|---|---|
| `api.js` | Single place for network calls; builds query strings, attaches token, converts failures into `ApiError(message, status, details)`; 401 on a protected call triggers logout |
| `context/AuthContext.jsx` | Holds `user`; restores the session from the saved token on load via `/auth/me`; exposes `login/register/logout` |
| `App.jsx` | Routes; `ProtectedRoute` and `GuestRoute` redirect based on auth |
| `pages/AuthPage.jsx` | One component for login and register, shows server field errors |
| `pages/Dashboard.jsx` | Owns filters, list, stats and modal state; debounces search (300 ms); refreshes list and stats after every change |
| `components/*` | Presentational pieces (`StatsBar`, `Filters`, `ApplicationTable`, `ApplicationForm`) |
| `utils.js` | Status list, date helpers, `fieldErrors` |

## 3. Things worth being able to explain

- **Why the list uses `aggregate` instead of `find().sort()`**: in MongoDB, ascending sort puts missing/null dates *first*. The aggregation adds `_noDeadline` (0 if there's a deadline, 1 if not) and sorts by it first so undated applications go last.
- **Why `escapeRegex` on search**: user input goes into `new RegExp`. Without escaping, `.*` would match everything and a bad pattern could throw or cause a slow regex (ReDoS).
- **Why ownership is in the query, not a separate check**: one query that can only ever return the user's own records can't be forgotten in a later code path. Returning 404 (not 403) avoids revealing that someone else's id exists.
- **Why zod strips unknown keys**: stops mass-assignment (a client sending `user` or `statusHistory`). Tested in `applications.test.js`.
- **JWT trade-offs**: stateless and simple, but can't be revoked before expiry; stored in `localStorage` so XSS could steal it. httpOnly cookies + CSRF protection is the stronger option (listed under limitations).
- **Why `Field` is defined outside `ApplicationForm`**: a component declared inside another is a new component each render, so inputs would remount and lose focus on every keystroke.
- **Debounce**: without it, every keystroke fires a request.
- **Status history**: appended only when the status really changes, giving an audit trail for later UI.
- **Dates**: date-only values from `<input type="date">` become UTC-midnight; stats compare against start of today in UTC. That's the known timezone limitation.
- **Stats "active" statuses**: deadlines only count as overdue/upcoming while the application is still open (not Offer/Rejected).

## 4. Questions you might get asked

1. Walk me through what happens when a user logs in. *(section 1 flow, with `login` → bcrypt compare → `jwt.sign` → token saved → `/auth/me` on reload)*
2. How would you add "forgot password"? *(reset token with expiry stored hashed, emailed link, new password route, invalidate token after use)*
3. What happens if two tabs edit the same application? *(last write wins; could add optimistic concurrency with Mongoose `__v` / `updatedAt` check)*
4. How would you scale the search? *(text index or Atlas Search; escape/limit query length)*
5. How would you deploy it? *(API on Render/Railway, Mongo Atlas, client on Vercel/Netlify with `VITE_API_URL` or a reverse proxy)*
6. What would you test next? *(frontend component tests with React Testing Library, e2e with Playwright)*

## 5. Before you submit

- Run both apps locally and click through the manual checklist in the README.
- Run `npm test` in `server/` yourself and note the real result.
- Take 3–4 screenshots into `docs/screenshots/` and link them in the README.
- Do the Code0 tasks in the extension for real (see the README table), then fill in the section honestly.
- Change at least a few things yourself (a new field, a UI tweak) so you know where everything lives.
- Create the public GitHub repo, push, and submit the link before the 72-hour deadline.
