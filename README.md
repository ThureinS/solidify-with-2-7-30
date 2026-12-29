# Solidify

Solidify helps you keep what you learned. You write a short note and the
question it answers. Solidify asks you that question again after 2, 7 and
30 days, and each time you say whether you remembered it.

**Try it without an account:** https://solidify-with-2-7-30-7dc4.vercel.app

- **2, 7, 30 days.** The next date counts from the day you answered, not from
  the day it was planned. A late answer costs nothing. After the third
  remembered answer the note is finished. If you forgot it, it starts again
  at 2 days.
- **Adaptive dates.** A note can also use FSRS, an open method that picks each
  date from your answers and shows the chance that you still remember it.
- **Undo** for every answer, skip, delete and change.
- **Calendar** with what you answered and what is coming, search, statistics,
  and a download of all your notes.

**API:** https://solidify-with-2-7-30-git-main-thureinss-projects.vercel.app
(all endpoints with examples at `/api/v1/docs`)

It began as the project of a back-end course. More to read:

| | |
|---|---|
| [`user-manual.md`](./user-manual.md) | how to use the app |
| [`CONTEXT.md`](./CONTEXT.md) | the words used in the code |
| [`docs/adr/`](./docs/adr) | decisions and their reasons |
| [`docs/design-system.md`](./docs/design-system.md) | colours, text sizes, parts of a page |
| [`developer-handover.md`](./developer-handover.md) | the back end in detail |
| [`implementation-journey.md`](./implementation-journey.md) | how the first version was built, step by step |

## Stack

React and Vite in the front end, with hand-written CSS. Node.js + Express,
PostgreSQL via Prisma, JWT auth (bcrypt password hashing) and Zod validation
in the back end. Vitest and Playwright for the tests, Docker Compose for the
full local stack (Postgres, Redis, API, worker), GitHub Actions for CI.

**Bonus: a background email queue** (BullMQ + Redis + nodemailer) sends a
welcome email when a user registers. The API and worker never talk to each
other directly, only through Redis. The worker skips test addresses
(`@example.com`, `.net`, `.org`), so seed and test sign-ups send no mail.
See `implementation-journey.md` for the full build story.

`Dockerfile` is multi-stage with two independent final targets -- `api` and
`worker` (`docker-compose.yml` builds each via `build.target`) -- so both can
run fully containerized locally, alongside Postgres and Redis, without a
host Node install at all. In production the API still deploys to Vercel as
a plain serverless-style Express app (see "Deploying" below); the worker is
the one piece that *has* to run somewhere long-lived, since a queue
consumer listens forever and serverless functions fundamentally can't do
that.

The front end lives in [`frontend/`](./frontend) with its own
`package.json`. A visitor without an account gets the same pages with sample
notes that stay in the browser
([ADR 0005](./docs/adr/0005-demo-runs-in-the-browser.md)).

## Running locally

Two ways to run the API locally -- pick one, don't run both at once (they'd
fight over port 3000):

**Dev mode** (hot reload via `nodemon`, recommended while iterating):

```bash
cp .env.example .env          # then set JWT_SECRET to a random string, e.g.:
                               # node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
docker compose up -d db redis worker   # local Postgres, Redis, and the email worker
npx prisma migrate deploy              # applies the committed migrations
npm run seed                           # creates demo@example.com / Demo1234 (USER)
                                        # and admin@example.com / Admin1234 (ADMIN)
npm run dev                            # starts the server on :3000, restarts on file changes
```

Then the front end, in a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                            # http://localhost:5173
```

**Full Docker mode** (API, Postgres, Redis, and the worker all containerized,
no host Node process for the API -- closer to how it'd run in production):

```bash
cp .env.example .env          # same as above
docker compose up -d          # builds + starts db, redis, api, and worker
npx prisma migrate deploy     # run from the host -- Postgres's port is still published
npm run seed
```

API docs (Swagger UI, every endpoint with an example): `GET /api/v1/docs`.

Proof that the database indexes are used (`EXPLAIN ANALYZE` plans, read in
plain language): [`docs/query-plans.md`](./docs/query-plans.md).

### Tests

```bash
npm test                       # rules and helpers, no database needed
npm run test:db                # the API on a real Postgres
cd frontend
npm run lint
npx playwright install chromium webkit   # once
npm run test:e2e               # the whole app in Chromium and WebKit (Safari)
```

`test:db` uses its own database `solidify_test`, `test:e2e` uses
`solidify_e2e`. Both are made on the local Postgres when they do not exist.
Another address goes into `TEST_DATABASE_URL` or `E2E_DATABASE_URL`; both
refuse a database that is not on this computer. The browser tests also check
every page with axe, a tool that finds accessibility problems. CI runs all
of this on every push.

### Safety limits

- **Postgres statement timeout: 10 s.** Postgres cancels any single SQL
  statement that runs longer than that, and the API returns a normal 500
  error. Every real query takes a few milliseconds, so only a broken query
  hits it. Locally it is set in the pool config in `src/lib/prisma.js`. On
  Neon's pooled URL it can't be set there, so it is set on the database role
  instead (see "Deploying", step 4).
- **Redis memory limit: 128 MB, policy `noeviction`** (`docker-compose.yml`).
  The same Redis holds the BullMQ email queue, and BullMQ needs
  `noeviction`: an evicted (deleted to free memory) job is a lost email.
  When Redis is full, it refuses new writes instead. The due-items cache
  write ignores that error, and cache keys expire on their own. Run
  `docker compose up -d redis` once to apply the limit to an existing container.

### Email queue (optional)

The welcome-email worker needs a real Gmail account to actually send mail.
Without it, everything else works exactly the same -- registering still
succeeds, the app just enqueues no job (see `src/lib/emailQueue.js`'s
`REDIS_URL`-gated null-guard) or the worker fails to authenticate with Gmail
(harmless -- BullMQ retries 3x with backoff, then leaves the job in the
failed set for inspection).

1. Turn on 2-Step Verification on a Gmail account, then create an **App
   Password** at https://myaccount.google.com/apppasswords
2. Set `GMAIL_USER` (the Gmail address) and `GMAIL_APP_PASSWORD` (the
   16-character App Password) in `.env`
3. `docker compose up -d --force-recreate worker` -- `env_file` values are
   only read when a container is *created*, so a plain `restart` won't pick
   up credentials added after the container first started
4. Register a new account and check `docker compose logs -f worker`

## Deploying (Neon + Vercel)

1. Create a Vercel project from this repo and, from the Vercel Marketplace,
   install the **Neon** integration ("Vercel-managed" option creates the Neon
   account/project for you). It auto-injects `DATABASE_URL` (pooled) and
   `DATABASE_URL_UNPOOLED` (direct) as Vercel environment variables.
2. Add `JWT_SECRET` yourself in Vercel's project environment variables (any
   long random string, same as local).
3. Apply migrations to Neon once, manually, from your machine, using the
   **direct** (unpooled) connection string — pooled connections don't
   reliably support the locking Prisma Migrate needs:
   ```bash
   DATABASE_URL_UNPOOLED="<paste Neon's direct connection string>" npx prisma migrate deploy
   ```
4. Set the 10 s statement timeout on the database role, once, in Neon's SQL
   Editor. Find the role name with `SELECT current_user;`, then run:
   ```sql
   ALTER ROLE <your_role> SET statement_timeout = '10s';
   ```
   Why here and not in code: Neon's pooled URL goes through PgBouncer.
   Neon's PgBouncer config accepts only one extra connection setting
   (`extra_float_digits`) and refuses the rest, so
   `src/lib/prisma.js` leaves it out when the host contains `-pooler`. A role
   setting applies to every new session of that role, pooled or direct. It
   also covers `prisma migrate deploy`; raise it for that session if a large
   migration ever needs more than 10 s per statement.
5. Deploy. Vercel auto-detects the Express app straight from `src/app.js`
   (no `vercel.json` or extra entry file needed for the standard case).
6. Verify on the deployed URL, in order: `/api/v1/health` → register → login
   → add an item → due queue → review → **open `/api/v1/docs` in a browser
   and confirm it actually renders** (Swagger UI serves static assets via
   `express.static`, which Vercel's docs flag as unsupported in some cases —
   don't assume a 200 on the HTML means the page looks right; if the styling
   is broken, point `swaggerUi.setup()` at a CDN copy of the CSS/JS instead
   of the locally-bundled one).
7. First request after idle will be slow (cold start) — that's normal.

## Endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/v1/auth/register` | — | email + password (min 8 chars, 1 letter, 1 number) |
| POST | `/api/v1/auth/login` | — | returns `{ accessToken, refreshToken }`; rate-limited (10 / 15 min per IP) |
| GET | `/api/v1/auth/me` | user | own account info, never the password hash |
| POST | `/api/v1/auth/change-password` | user | `{ currentPassword, newPassword }`; ends all other sessions, returns a new token pair |
| POST | `/api/v1/auth/refresh` | — | `{ refreshToken }`; returns a new pair, the old refresh token stops working |
| POST | `/api/v1/auth/logout` | — | `{ refreshToken }`; revokes that login's tokens; 204 even if already revoked |
| GET | `/api/v1/health` | — | liveness check |
| POST | `/api/v1/items` | user | `{ text, question?, date }` |
| GET | `/api/v1/items` | user | `?status=active\|archived\|all&due=&q=&page=&limit=`; `due` = one day, `q` = search |
| GET | `/api/v1/items/due` | user | `?date=YYYY-MM-DD` |
| GET | `/api/v1/items/upcoming` | user | `?date=`; how many notes wait on each day after it |
| GET | `/api/v1/items/review-history` | user | `?year=&date=`; active days of one year; `currentStreak` only with `date` |
| GET | `/api/v1/items/stats` | user | `?date=` optional; weekly counts (empty weeks as 0), items by mode, Adaptive grades |
| GET | `/api/v1/items/:id` | user | full text + review history |
| GET | `/api/v1/items/:id/curve` | user | `?date=` optional; `{ points: [] }` for a Fixed item or an Adaptive item with no graded review |
| PATCH | `/api/v1/items/:id` | user | text and question, schedule unchanged |
| DELETE | `/api/v1/items/:id` | user | soft delete |
| POST | `/api/v1/items/:id/restore` | user | takes the delete back |
| POST | `/api/v1/items/:id/undo` | user | takes back the last review, skip, reset or mode switch; one step |
| POST | `/api/v1/items/:id/review` | user | `{ date, grade? }`, must be due; `grade` is required for Adaptive; Fixed takes `GOOD` or `AGAIN` ([ADR 0006](./docs/adr/0006-forgotten-fixed-notes-start-again.md)) |
| POST | `/api/v1/items/:id/skip` | user | `{ date }`, pushes due date by 1 day |
| POST | `/api/v1/items/:id/reset` | user | `{ date }`; schedule starts over, review history stays |
| POST | `/api/v1/items/:id/mode` | user | `{ mode, date, finalIntervalDays? }`; switches mode, same start-over as reset |
| GET | `/api/v1/export` | user | `?includeDeleted=true\|false` |
| GET | `/api/v1/admin/users` | admin | paginated |
| POST | `/api/v1/admin/users/:id/suspend` | admin | can't suspend self (`CANNOT_SUSPEND_SELF`) or the demo account (`CANNOT_SUSPEND_DEMO`), both 403 |
| POST | `/api/v1/admin/users/:id/unsuspend` | admin | |
| GET | `/api/v1/demo/items/...`, `/api/v1/demo/export` | — | public read-only demo: the same GET paths, always the demo account; writes get 403 `DEMO_READ_ONLY` |

Every error response uses one shape: `{ "error": { "message", "code" } }`.

Every `date` (query or body) must be `YYYY-MM-DD` **and** a real calendar
date: `2026-02-30` gets a 400 `VALIDATION_ERROR` instead of silently rolling
over to March 2.

## Known trade-offs (deliberate)

- **The client-supplied "today" date is trusted.** All scheduling math uses
  the date the client sends, never the server clock — this keeps the app
  timezone-safe, and since it's a personal tool, a user could at most cheat
  their own review schedule.
- **Short access tokens + refresh tokens** (built 2026-08-03; the original
  spec had one 7-day JWT). The access token lasts 30 minutes; the refresh
  token lasts 30 days and is replaced on every use. More moving parts, but
  a leaked access token is useful for minutes, not a week.
- **No password recovery, email reminders, file upload or tags** —
  backlogged deliberately to keep scope to the spec.
