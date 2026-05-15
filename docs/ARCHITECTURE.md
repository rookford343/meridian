# Meridian — Architecture

Technical reference for developers and contributors.

---

## Overview

Meridian is a TypeScript monorepo with a Hono/Bun backend and a React/Vite frontend. Both are workspace packages under the root `package.json`. SQLite via `bun:sqlite` is the database. Claude API integration is optional and degrades gracefully.

---

## Monorepo structure

```
meridian/
├── package.json              ← Bun workspace root (workspaces: [backend, frontend])
├── bun.lock
├── tsconfig.base.json        ← Shared TS config
├── .env.example
├── .env                      ← JWT_SECRET, ENCRYPTION_SALT, PORT (gitignored)
├── data/
│   └── meridian.db           ← SQLite (gitignored)
├── docs/                     ← This documentation
├── backend/
│   ├── package.json
│   └── src/
│       ├── index.ts          ← Hono app entry, mounts all routers
│       ├── db.ts             ← bun:sqlite setup, migrations (CREATE IF NOT EXISTS), seed
│       ├── auth.ts           ← bcryptjs (passphrase), jose (JWT), AES-GCM (API key encrypt)
│       ├── config.ts         ← Zod env validation
│       ├── session-store.ts  ← In-memory Map<token, ConfidentialItem[]> for confidential items
│       ├── middleware/
│       │   ├── auth.middleware.ts     ← JWT verification, attaches to all private routes
│       │   └── share.middleware.ts    ← (reserved for future share-token middleware)
│       ├── routers/          ← One file per domain
│       │   ├── auth.router.ts
│       │   ├── profile.router.ts
│       │   ├── north-star.router.ts
│       │   ├── non-negotiables.router.ts
│       │   ├── priorities.router.ts
│       │   ├── goals.router.ts
│       │   ├── books.router.ts
│       │   ├── insights.router.ts
│       │   ├── settings.router.ts
│       │   ├── claude.router.ts
│       │   ├── checkin.router.ts
│       │   ├── distractions.router.ts
│       │   ├── team.router.ts         ← Share token CRUD + public /shared/:token view
│       │   ├── delegation.router.ts
│       │   ├── energy.router.ts
│       │   └── review.router.ts
│       └── services/
│           ├── claude.service.ts      ← Anthropic SDK wrapper, all AI functions
│           ├── insights.service.ts    ← Daily insight rotation logic
│           └── reading-plan.service.ts ← (reserved)
└── frontend/
    ├── package.json
    ├── vite.config.ts                 ← Proxies /api/* to backend:3001
    ├── tailwind.config.js
    └── src/
        ├── api/client.ts              ← Typed API client with fetch wrapper
        ├── store/auth.tsx             ← AuthContext (token in localStorage)
        ├── components/
        │   └── Layout.tsx             ← Sidebar nav + Outlet
        └── pages/
            ├── Login.tsx
            ├── Setup.tsx
            ├── NorthStar.tsx          ← The anchor view (printable poster)
            ├── DailyCheckin.tsx       ← 3-question form + Claude morning brief SSE
            ├── Goals.tsx
            ├── Priorities.tsx
            ├── NonNegotiables.tsx
            ├── Books.tsx              ← Kanban by status (want/reading/done)
            ├── Insights.tsx           ← Daily insight card with reflection input
            ├── Distractions.tsx       ← Log + weekly bar chart report
            ├── Delegation.tsx
            ├── Energy.tsx
            ├── Team.tsx               ← Share token management
            ├── Review.tsx             ← Quarterly review with Claude narrative
            ├── Shared.tsx             ← Public /shared/:token view (no auth)
            └── Settings.tsx           ← Profile + Claude API key
```

---

## API routes

All routes are prefixed with `/api` via the Vite proxy.

```
POST /auth/setup          ← First run: create passphrase + initial profile
POST /auth/login          ← Passphrase → JWT
GET  /auth/me
POST /auth/logout

GET/PUT  /profile
GET/PUT  /north-star

GET/POST/PUT/DELETE /goals
GET/POST/PUT/DELETE /priorities
PUT /priorities/:id/verify-boss

GET/POST/PUT/DELETE /non-negotiables
GET/POST/PUT/DELETE /books
GET/POST/PUT/DELETE /delegation
GET/POST/PUT/DELETE /energy-windows
GET/POST/DELETE     /review-periods
POST /review-periods/:id/generate

GET /insights/today
GET /insights
PUT /insights/today/dismiss
PUT /insights/today/respond

GET/POST    /checkin/today
GET         /distractions (+ ?since=)
GET         /distractions/report
POST/DELETE /distractions

GET/POST/DELETE /team/tokens
GET             /shared/:token   ← PUBLIC: no JWT required

GET/PUT/DELETE  /settings/api-key

POST /claude/generate-mission
POST /claude/morning-brief       ← Streaming SSE
POST /claude/reading-plan
POST /claude/recommend-books
POST /claude/coaching-question
```

---

## Data model

Core tables in `data/meridian.db`:

| Table | Key fields |
|-------|-----------|
| `app_user` | passphrase_hash, claude_api_key_encrypted |
| `profile` | display_name, title, organization, role_summary, boss_name, boss_title, team_size |
| `north_star` | mission_sentence, top_priorities (JSON), theme_word |
| `goal` | category, title, why, target_date, status, is_confidential, linked_book_ids (JSON) |
| `priority` | horizon, period_label, title, status, boss_verified, is_confidential, sort_order |
| `non_negotiable` | title, category, time_block, recurrence, custom_days (JSON), is_active |
| `book` | title, author, status, rating, my_notes, linked_goal_ids (JSON), sort_order |
| `insight` | book_slug, concept_name, body, prompt_question, tags (JSON) |
| `daily_insight` | date (unique per day), insight_id, surfaced_on, dismissed, user_response |
| `daily_checkin` | date (unique), q1_intention, q2_blocker, q3_anchors, ai_brief, completed_at |
| `distraction_entry` | date, type, description, estimated_minutes, was_necessary, priority_displaced |
| `delegation_item` | title, delegated_to, status, expected_by, check_in_frequency |
| `energy_window` | label, energy_type, start_time, end_time, days (JSON) |
| `share_token` | token_hash (bcrypt), label, expires_at, is_active |
| `review_period` | label, start_date, end_date, generated_narrative, generated_at |

---

## Confidentiality architecture

Three-layer system for "confidential" goals and priorities:

1. **Flag in UI** — user checks "Mark as confidential". Item shows a lock badge.
2. **Session store** — `session-store.ts` holds confidential items in a `Map<jwtToken, ConfidentialItem[]>`. Never touches SQLite. Lost on server restart. Users are warned on creation.
3. **Claude firewall** — `claude.service.ts → buildContext()` accepts a token parameter but **never reads from session-store**. The parameter is accepted but intentionally unused for confidential data. This is enforced at the service layer, not the router layer.

**Team share view** (`/shared/:token`): reads only from SQLite. Confidential items have no SQLite row, so they cannot appear.

---

## Claude integration

All AI calls go through `claude.service.ts`. Functions:

| Function | Description |
|----------|-------------|
| `generateMissionSentence()` | 1-2 sentence mission from profile/role context |
| `streamMorningBrief()` | Async generator, 3-paragraph brief, SSE streaming |
| `generateReadingPlan()` | Orders "want to read" books by goal relevance |
| `recommendBooks()` | 3-5 books with reasons matching active goals |
| `generateCoachingQuestion()` | One pointed question based on distraction patterns |
| `generateQuarterlyReview()` | Long-form narrative: priorities, goals, delegation, time patterns, growth |

`getClient(token)` decrypts the stored API key and returns an Anthropic SDK instance, or `null` if no key is configured. Every AI feature returns graceful errors (402) when the client is null.

**Model**: `claude-sonnet-4-6` throughout.

---

## Authentication

Single-user passphrase authentication:
- Passphrase hashed with `bcryptjs` (12 rounds)
- JWT signed with `jose` (HS256, 30-day expiry)
- `authMiddleware` verifies JWT on every protected route
- Token stored in browser `localStorage` as `meridian_token`

---

## Key implementation patterns

**SQLite bindings**: Always use typed `Binding = string | number | boolean | null` arrays. Never spread into `db.run()`. Bun's `bun:sqlite` types are strict — `SQLQueryBindings` is a scalar union, not `unknown[]`.

**Dynamic field updates**: Filter allowed fields, build `SET field = ?` clauses, collect values in order. The profile, north-star, and delegation routers all follow this pattern.

**JSON in SQLite**: Array fields (`top_priorities`, `custom_days`, `days`, `linked_book_ids`, `linked_goal_ids`) are stored as JSON strings. Serialize on write with `JSON.stringify`, parse on read with `JSON.parse`.

**SSE streaming**: Morning brief uses `ReadableStream` with `text/event-stream` content type. Each chunk: `data: {"text":"..."}\n\n`. Terminal: `data: [DONE]\n\n`. The frontend reads via `ReadableStreamDefaultReader`.

---

## Adding a new domain

1. Create `backend/src/routers/{domain}.router.ts` with route handlers
2. Mount in `backend/src/index.ts`: `app.route('/{path}', router)`
3. Add types to `frontend/src/api/client.ts`
4. Add the API namespace to the `api` object in `client.ts`
5. Create `frontend/src/pages/{Domain}.tsx`
6. Add the route to `App.tsx`
7. Add the nav item to `Layout.tsx`
8. Run `bun run typecheck` in both `backend/` and `frontend/`
