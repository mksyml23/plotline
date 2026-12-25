# Plotline project handoff

**Repository:** `C:\Users\mksym\Downloads\plotline-content\plotline`
**Current branch:** `main`
**Current milestone:** Milestone 3 committed; use the repository and current tests as the source of truth.

## Product and architecture

Plotline is an early-stage learning platform: learners choose a topic and preferences, get a structured course, study lessons with practice, ask a lesson-aware tutor, and track progress. The product aims to support learners internationally. Today, the interface and built-in lesson are English/Dutch; generated course content offers additional language choices.

The application is a Next.js App Router project. Server-rendered pages live in `src/app`; interactive React components are in `src/components`; typed lesson and subject content is in `src/content`; shared course, account, progress, localization, and tutor logic is in `src/lib`; interactive mathematics visualizations are in `src/viz`. Route handlers validate requests and call application logic. SQLite persistence is implemented directly in `src/lib/db.ts`; there is no separate repository abstraction or migration runner.

## Milestones

| Milestone | Commit |
| --- | --- |
| Milestone 1 — technical audit and resilience improvements | `6b03a7047a9c9b5e5b11ac506c46a2cfb09584a5` |
| Milestone 2 — production readiness and account infrastructure | `9416e202ecb0f3ea1b638ca88655256251e25c8a` |
| Milestone 3 — complete product experience and premium UI | `bf5446d797f316f5847a9c6115167419ee768655` |

## Implemented features and locations

- **Public product site:** localized landing page, actual interactive exponential-growth graph, honest feature/availability descriptions, topic catalog, footer, and global brand metadata — `src/app/page.tsx`, `src/app/layout.tsx`, `src/components/Footer.tsx`, `src/lib/brand.ts`.
- **Shared interface:** responsive desktop/mobile navigation, interface-language switch, theme preference, skip link, design tokens, focus styling, reduced-motion handling, and shared page styles — `src/components/Chrome.tsx`, `src/components/SkipLink.tsx`, `src/app/globals.css`, `src/lib/i18n.ts`.
- **Course creation and library:** topic, objectives, prior knowledge, difficulty, audience, course language, length, and learning style; outline generation followed by lesson/test generation; labeled demo mode; saved-course list, search and filters; resume, answer checking, completion and best-score tracking — `src/app/create/page.tsx`, `src/lib/course.ts`, `src/components/CourseCard.tsx`.
- **Learning content:** one complete built-in interactive mathematics lesson, structured sections, exercises and knowledge checks, explanatory feedback, graphs/sliders/simulations, and English/Dutch content — `src/content/lessons/exponential-growth.ts`, `src/content/catalog.ts`, `src/components/LessonPlayer.tsx`, `src/components/QuestionCard.tsx`, `src/components/KnowledgeCheck.tsx`, `src/viz/`.
- **Tutor:** streaming Anthropic tutor with lesson, section, graph and validated misconception context; fixed lesson-note demo mode when live AI is unavailable — `src/app/api/tutor/route.ts`, `src/lib/tutor/`.
- **Accounts and progress:** registration, login, logout, session expiry, password-confirmed account deletion, account-specific course storage, validated/merged progress, browser-local progress, and course sync — `src/app/api/account/route.ts`, `src/app/account/page.tsx`, `src/lib/db.ts`, `src/lib/progress.ts`, `src/lib/sync.ts`, `src/lib/useProgress.ts`.
- **Dashboard and discovery:** saved course cards, real course completion, built-in lesson progress, library links, and honest unfinished-topic states — `src/app/dashboard/page.tsx`, `src/components/Dashboard.tsx`, `src/app/subjects/`.
- **Trust and operational basics:** privacy, terms, and contact status pages explicitly disclose what is not ready; health endpoint checks SQLite; security headers, same-origin write checks, bounded request bodies, account isolation, and `noindex` metadata for private/account pages — `src/app/privacy/`, `src/app/terms/`, `src/app/contact/`, `src/app/api/health/route.ts`, `src/lib/http.ts`, `next.config.mjs`.

The pages and flows above are implemented, but this is not a claim that every feature is production-ready or has undergone full browser, accessibility, or security certification.

## Technology and dependencies

- Node.js `>=22.13.0`; deployment blueprint requests Node 22.
- Next.js `^16.5.3`, React/React DOM `^19.3.1`, TypeScript `^5.9.3` with strict project settings.
- Node built-in `node:sqlite` (`DatabaseSync`) and SQLite; no ORM.
- `@anthropic-ai/sdk` for course generation and the tutor.
- `@fontsource-variable/bricolage-grotesque` and `@fontsource-variable/instrument-sans`; CSS-based styling, no UI component framework.
- Vitest `^5.1.2`; tests are in `tests/`. Available scripts: `npm test`, `npm run typecheck`, `npm run build`, `npm start`, `npm run dev`. There is no lint script configured.
- Render Node web-service blueprint: `render.yaml`. CI workflow: `.github/workflows/ci.yml`.

## API integrations and configuration

| Variable | Use |
| --- | --- |
| `ANTHROPIC_API_KEY` | Server-only Anthropic credential. Without it, tutor and course generation use labeled demo content. |
| `ANTHROPIC_MODEL` | Model used by tutor and course routes; default in code is `claude-sonnet-5-6`. |
| `ANTHROPIC_EFFORT` | Tutor reasoning effort; defaults to `low`; `none` omits the setting. |
| `TUTOR_PROVIDER` | `demo` forces demo mode; otherwise a key and enabled AI select Anthropic. |
| `PLOTLINE_AI_ENABLED` | Set to `false` to disable live AI for both features without removing the key. |
| `TUTOR_LIMIT_PER_CLIENT`, `TUTOR_LIMIT_GLOBAL` | Positive integer hourly request caps, defaults 60 and 300; apply to combined tutor/course requests per server process. |
| `DATABASE_PATH` | SQLite file path; defaults to `data/plotline.db`. Use `:memory:` only for tests. |
| `NODE_VERSION` | Render blueprint sets this to `22`. |

The app also uses Render's `/api/health` check. No email, analytics, payment, external database, or durable rate-limit service is integrated. Keep all provider credentials server-side.

## Incomplete and not production-ready

- Only exponential growth is a complete built-in lesson. Other mathematics topics are catalog entries/outlines, not complete lessons.
- Course generation depends on a working Anthropic key for topic-specific content. Without it, the fixed sample is not content about the requested topic. The tutor's built-in context is centered on the one existing lesson; it is not a general tutor for generated courses.
- Progress and course completion are not a full learning analytics, assessment, XP, streak, goals, achievements, or recommendation system. There is no public catalog of real courses.
- English and Dutch are the supported interface/content localizations. Other course-language choices do not imply translated UI. Further languages and comprehensive locale-aware content need work.
- There is no email verification, password reset, monitored support channel, or formal/legal-reviewed privacy notice or terms. The current contact, privacy, and terms pages are status disclosures, not an operational contact service or legal documents.
- Age checks, parental consent, and a complete child-safety/safeguarding program are absent. The app itself states it is not ready for unsupervised use by minors or public production.
- No complete end-to-end account-to-live-AI acceptance suite, mobile device matrix, WCAG audit, load test, or independent security review is established by the repository's unit tests.

## Known security, privacy, storage, and AI-cost limitations

- **Storage durability:** the current Render blueprint uses the free web-service plan and attaches no persistent disk. Its filesystem is ephemeral; SQLite account data can be lost on restart or deployment. Health success only means SQLite answered a query. A disk-backed single instance or an explicitly approved database migration is needed before retaining real accounts.
- **Database evolution:** SQLite tables are created at runtime with `CREATE TABLE IF NOT EXISTS`. There is no migration runner, PostgreSQL adapter, `DATABASE_URL`, or tested export/restore procedure.
- **AI limits are not budgets:** in-memory hourly request caps count requests, not tokens or dollars; are not associated with accounts; reset on restart; and do not coordinate across instances. No per-user quotas, usage ledger, token measurement, or global spend ceiling exists. The kill switch is only a disable control.
- **Client identity:** AI rate limiting uses forwarded client-IP headers. Verify the hosting proxy overwrites or safely constructs those headers before relying on them; do not treat arbitrary client-supplied forwarding headers as trusted identity.
- **Account lifecycle:** registration returns an explicit conflict for an already-used email, which can enumerate accounts. There is no verified email or password recovery flow. Session tokens are random and stored hashed; cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production, but this does not replace a full production security review.
- **Data handling:** course/progress data may be in browser storage or SQLite. When live AI is enabled, course requests and tutor messages/context are sent server-side to Anthropic. Learners are warned not to submit sensitive information; the privacy page is not a substitute for reviewed disclosures, retention rules, or consent.
- **Assessment integrity:** generated-course answers are checked in the browser, so answer data can be inspected. Do not use this content or score tracking for formal grading.
- Security headers currently include `X-Content-Type-Options`, `Referrer-Policy`, and `X-Frame-Options`. Same-origin checks and bounded JSON bodies exist; these measures are not evidence of comprehensive security certification.

## Before any public launch

Treat these as launch gates, not already completed work:

1. **Decide and fund durable storage:** with explicit owner approval, choose one durable single-instance SQLite disk or approve a managed database and migration. Configure the production path (`DATABASE_PATH` where appropriate), durable backups, restore procedures, and verify restoration before accepting learner data. Keep paid infrastructure decisions with the owner.
2. **Harden account lifecycle:** select and approve an email provider and sender domain; implement monitored verification and password reset with short-lived single-use tokens, non-enumerating responses, and session invalidation. Do not ship mail credentials in code or client bundles.
3. **Set operational AI limits:** configure the model and key as server secrets; implement durable shared rate limiting and usage/token accounting, per-account and global spending controls, alerts, and an operator-tested kill switch. Verify trusted proxy identity first.
4. **Complete privacy, legal, and safeguarding review:** publish reviewed privacy/terms, decide data collection, retention, deletion and AI disclosures, establish a monitored support/reporting channel, and complete jurisdiction-appropriate minor/parental-consent and child-safety review. Do not claim legal compliance without that review.
5. **Validate the release candidate:** run the project test, typecheck, and production-build commands; exercise registration/login/deletion, account isolation, real course creation and tutor behavior with approved test credentials, data persistence through restart/restore, error paths, and representative mobile/keyboard/screen-reader flows. Resolve regressions and arrange independent security review before opening registration publicly.

## Five highest-priority next development tasks

1. **Durable account data and recovery:** design the approved production storage path, backup/restore drills, deployment persistence, and operational health/backup monitoring.
2. **Measured AI cost controls:** shared durable limits, account-aware usage records, token accounting, budget thresholds/alerts, and tested emergency disable procedure.
3. **Safe account lifecycle:** non-enumerating registration, email verification, password reset, session invalidation, and abuse-resistant recovery after provider approval.
4. **Privacy and child-safety readiness:** product data map/retention controls, reviewed disclosures and terms, contact/reporting workflow, age/consent decisions, and professional review.
5. **Complete learning journey and quality suite:** broaden complete lessons/interactions, adapt tutor context to generated courses, and add end-to-end persistence, accessibility, and responsive coverage for the core learner journey.

## Instructions for future AI coding agents

- Read this handoff, `README.md`, relevant code, and existing tests before changing behavior. Treat implementation as authoritative when older documentation conflicts.
- Preserve the existing Next.js/React/TypeScript architecture and working lesson/account flows. Make focused changes; avoid rebuilding, unnecessary dependencies, speculative features, and unsupported marketing claims.
- Work only in this Plotline repository. Never touch other projects. Do not expose secrets, put keys in client code/logs, or fabricate course content, progress, achievements, usage, or successful external integrations.
- Do not provision services, create paid subscriptions, or perform irreversible schema/data migrations without explicit owner approval. Do not delete learner data.
- Validate API inputs and stored/generated content, preserve account isolation, and keep server-side AI errors and credentials out of client responses.
- Keep interface language separate from course language. Update English/Dutch localization and relevant tests for user-facing text changes.
- Add focused tests for behavior changes; use the existing `npm test`, `npm run typecheck`, and `npm run build` commands as appropriate. Do not claim visual, mobile, accessibility, or live-provider checks unless actually performed.
- Review `git status` and the complete diff before committing. Commit only requested/scope-related files and report verified limitations plainly.
