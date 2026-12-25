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

## AI features

| Setting | Meaning |
| --- | --- |
| `ANTHROPIC_API_KEY` | Server only. Without it, the tutor and course generator use labelled sample content. |
| `ANTHROPIC_MODEL` | Default `claude-sonnet-5-6`; used by the tutor and course generator. |
| `ANTHROPIC_EFFORT` | Default `low`. `none` omits the setting. |
| `TUTOR_LIMIT_PER_CLIENT`, `TUTOR_LIMIT_GLOBAL` | Requests per hour (60 and 300). |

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
  `DATABASE_PATH` (default `data/plotline.db`). Production needs a persistent disk; without one,
  deploys or instance replacement can erase account data. Render's free web services do not provide
  persistent disks.
- No password reset or email verification yet. Before real students use the service, publish a privacy
  notice, settle consent requirements for minors (including GDPR), and set an AI spending limit.
- Interface text and built-in content support English and Dutch. Generated courses can be requested
  in other languages, but those languages are not available for the interface.
- Answers are checked in the browser, so a determined student can read them. Do not use this for grading.
- Rate limits are kept in memory per server instance and reset on restart.
