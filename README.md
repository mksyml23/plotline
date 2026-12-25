# Plotline

An AI-powered learning platform, starting with interactive mathematics lessons. Learners can explore
the built-in lesson, practise with feedback, ask a lesson-aware tutor, and generate courses in their
chosen course language. The interface is available in English and Dutch.

## Run it

Needs Node 22.13 or newer.

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

```bash
npm test && npm run typecheck && npm run build && npm start
```

## Deploy on Render

1. Push this folder to a GitHub repository.
2. In Render choose **New > Blueprint** and select the repository. `render.yaml` sets the build, start and health check.
3. Enter `ANTHROPIC_API_KEY` when asked, or leave it empty for demo mode.

Manual setup instead: a Node web service with build command `npm ci --include=dev && npm run build`,
start command `npm start`, health check path `/api/health`.

### Production storage decision

The current Render Blueprint deliberately remains on the free web-service plan and does **not** attach
storage. Render filesystems are ephemeral by default, so this configuration can lose all SQLite account
data after a restart or deploy. `/api/health` now verifies that SQLite can open and answer a query; it
does not make the filesystem durable or verify the AI/email providers.

No paid service or database migration has been selected. Render's published prices, checked
2026-12-25:

| Option | Current starting cost | Fit and trade-offs |
| --- | --- | --- |
| SQLite on a Render persistent disk | $7/month for the smallest paid web service, plus $0.25/GB/month for disk; a 1 GB disk totals about $7.25/month | Smallest change: keep the current database and configure one instance. A disk is available only on a paid service and is not shared storage for horizontally scaled instances. Render takes daily disk snapshots kept for seven days; restoring one rolls back later writes. |
| Render managed PostgreSQL | $6/month for the smallest listed database size (256 MB RAM), plus $0.30/GB for expandable storage; a paid $7/month app service makes the combined starting total at least $13/month plus storage | Managed database, connection pooling and point-in-time recovery; better foundation for multiple app instances. Requires a PostgreSQL adapter, schema migrations, connection management, and a tested SQLite export/import. |

SQLite is appropriate for a small, single-instance MVP when durable disk and tested recovery are
configured. PostgreSQL is the stronger growth path, but the current `DatabaseSync` calls are synchronous
and concentrated in `src/lib/db.ts`, not behind a storage interface. Moving to PostgreSQL therefore
requires an explicit repository boundary and asynchronous transactions; this project has no migration
runner or `DATABASE_URL` support yet. Neither migration nor any service provisioning has been done.

To keep current accounts on Render, an operator must upgrade the web service to a paid plan, attach a
persistent disk mounted at `/var/data`, and set `DATABASE_PATH=/var/data/plotline.db` in the service's
environment. Keep the service to one instance, arrange and test off-service backups, and verify restore
before accepting real learner data. Alternatively, approve a managed PostgreSQL provider and fund the
adapter/migration work before creating a database. Do not point `DATABASE_PATH` at a path outside the
disk mount.

The live tutor and course generator additionally require `ANTHROPIC_API_KEY`, entered as a secret in
Render. Leaving it unset uses labelled sample content; it is not an AI fallback for production.

### Account lifecycle and email

Accounts support registration, login, logout and password-confirmed account deletion. Email
verification and password reset are **not implemented**: they need an approved email delivery provider,
verified sender/domain, delivery monitoring and a cost/privacy decision. Do not collect mail-provider
credentials or expose reset endpoints until that integration is selected. A future implementation should
store only hashes of cryptographically random, single-use, short-lived tokens; consume them atomically;
avoid revealing whether an email is registered; and invalidate existing sessions after a password reset.

For budgeting only, pricing checked 2026-12-25: [Resend](https://resend.com/pricing) lists transactional
email at $0 for 3,000 messages/month (100/day limit), then $20/month for 50,000; [Postmark](https://postmarkapp.com/pricing)
lists a free 100-message/month tier and Basic at $15/month for 10,000. Domain registration, if needed,
is extra. No provider, account or API key has been selected or configured.

## AI features

| Setting | Meaning |
| --- | --- |
| `ANTHROPIC_API_KEY` | Server only. Without it, the tutor and course generator use labelled sample content. |
| `ANTHROPIC_MODEL` | Default `claude-sonnet-5-6`; used by the tutor and course generator. |
| `ANTHROPIC_EFFORT` | Default `low`. `none` omits the setting. |
| `PLOTLINE_AI_ENABLED` | Set to `false` for a server-side kill switch that keeps the tutor and course generator in demo mode. |
| `TUTOR_LIMIT_PER_CLIENT`, `TUTOR_LIMIT_GLOBAL` | Combined tutor and course requests per hour (60 per client and 300 globally by default). |

Tutor demo mode is not AI: it returns notes written in the lesson file. Course demo mode uses a fixed
sample course and clearly labels it as a demo.

To add another model vendor, implement `TutorProvider` (`src/lib/tutor/types.ts`) and return it from
`src/lib/tutor/provider.ts`.

## Where things live

```
src/content/       subjects, topics and lessons as typed data
src/viz/           graph core and visualisations; registry.tsx maps names to components
src/lib/           maths, answer checking, progress, tutor
src/components/    interface
src/app/           pages and API routes
tests/             maths, lesson content, tutor API, progress
```

**New lesson:** add a file in `src/content/lessons/`, register it in `src/content/catalog.ts`, set the
topic's `lessonId`, and add its numeric answers to `EXPECTED` in `tests/content.test.ts`.
The standalone tutor page is currently written around one lesson.

**New visual:** write a component in `src/viz/`, add it to `registry.tsx`, refer to it from a lesson.

## Known limits

- One complete built-in lesson. Other topics have outlines only.
- Accounts (email and password) store generated courses and built-in lesson progress in SQLite at
  `DATABASE_PATH` (default `data/plotline.db`). A persistent disk or managed database is not configured;
  Render's current free web-service setup can lose account data.
- Password reset and email verification are not available. Before real students use the service, publish
  reviewed privacy terms, settle consent requirements for minors (including GDPR), and configure durable AI
  usage tracking and limits.
- Interface text and built-in content support English and Dutch. Generated courses can be requested
  in other languages, but those languages are not available for the interface.
- Answers are checked in the browser, so a determined student can read them. Do not use this for grading.
- Tutor/course and login rate limits are kept in memory per server instance and reset on restart; they do
  not coordinate across instances. Login limits are per email, and AI route client identity currently
  uses the first `X-Forwarded-For` value; confirm the proxy overwrites or safely constructs that header
  before relying on those limits. Production multi-instance use needs a shared limiter and verified
  trusted-proxy client identity. The AI limits bound requests, not token usage or spend; they are not
  associated with accounts and do not persist across restarts.
- Registration currently reports when an email is already in use (HTTP 409), so it can be used to
  enumerate registered addresses. Pair email verification with a non-enumerating registration flow
  before opening real-user registration.

Pricing sources: [Render pricing](https://render.com/pricing),
[Render persistent disks](https://render.com/docs/disks), and
[Render Postgres](https://render.com/docs/postgresql).
