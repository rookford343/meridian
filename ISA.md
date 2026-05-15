---
task: "Build Meridian leader clarity and management guide app"
slug: 20260515-meridian-leader-clarity-tool
project: Meridian
effort: E4
effort_source: classifier
phase: observe
progress: 0/134
mode: interactive
started: 2026-05-15T00:00:00Z
updated: 2026-05-15T00:00:00Z
---

## Problem

Leaders with ADD — and honestly all leaders — lose clarity on what they're supposed to accomplish. The workday floods in: fires, escalations, back-to-back meetings, context switches. By 3pm they've been busy for eight hours and haven't touched their quarterly priorities. There is no single anchor to pull them back. Goals exist in one tool, priorities in another, non-negotiables in their head. When a fire drill hits, the question "is this actually my job right now?" has no fast answer. The result is busyness mistaken for progress, teams confused about where the leader's head is, and career-defining deliverables that slip one distraction at a time.

## Vision

Open Meridian and be re-anchored in under ten seconds. Your mission sentence, this quarter's three priorities, your non-negotiables for the day — all on one card you could put on your wall. When a meeting request lands that has nothing to do with your Q2 priorities, you open Meridian and the answer is obvious. Your team has a read-only link they can bookmark. Your boss verification is logged. When quarterly review comes, Claude synthesizes everything since the last review into a narrative you can bring to your 1:1. The euphoric surprise: clarity is not something you have to fight for each morning — it's a tab you already have open.

## Out of Scope

- **No Goodreads API integration in v1.** Reading list is self-managed; Goodreads sync is a future enhancement requiring OAuth complexity this version defers.
- **No mobile native apps.** Browser-only; the use case is at a desk, not on the go.
- **No multi-user or SaaS model.** Strictly local, single-user per instance. Each person installs their own copy.
- **No cloud hosting or remote sync.** SQLite stays on the local machine. No AWS, no Supabase, no Firebase.
- **No calendar integration in v1.** Non-negotiables and energy windows are declared manually; no two-way sync with Outlook or Google Calendar.
- **No PAI dependency.** Meridian works for any user regardless of PAI setup.
- **No real-time notifications or alerts.** The app is pull-based; the user opens it when they need anchoring.
- **No custom domain or HTTPS in v1.** Localhost only. TLS can be added later following OfflineBudget's SSL pattern.
- **No multi-language support.** English only in v1.

## Principles

- **Clarity in ten seconds.** If a user cannot get re-anchored in under ten seconds by opening the North Star view, the design failed.
- **Privacy-by-default.** Data stays local. The user decides what leaves the machine (Claude API calls for non-confidential items; team share view via token). No data leaves without explicit user action.
- **Graceful degradation without AI.** Every feature works without a Claude API key. AI features layer on top of a fully functional base. A user without an API key experiences no broken states — only disabled buttons with a clear "Enable AI in Settings" affordance.
- **The app writes; Claude parses.** Claude never writes directly to the database. Claude-to-data input flows through a preview-and-confirm step. The user always has the final say before data is persisted.
- **Confidential items are not data.** Items flagged confidential never enter the database, never enter AI context, never appear in team share views. They are session-only RAM, explicitly ephemeral, and the user is warned of this on creation.
- **Documentation ships with the code.** No feature is complete without its documentation counterpart. README, SETUP, USER_GUIDE, and PRIVACY docs are first-class deliverables, not afterthoughts.

## Constraints

- **Bun runtime everywhere.** Never npm, never npx, never Python. Zero exceptions.
- **TypeScript throughout.** Frontend (React/Vite), backend (Hono), all scripts. No JavaScript files.
- **SQLite via `bun:sqlite`.** No external database server. One `data/meridian.db` file at repo root, gitignored.
- **Hono on Bun for backend.** Backend runs at port 3001.
- **React 19 + Vite 8 + Tailwind CSS for frontend.** Frontend dev server at port 5174.
- **OfflineBudget CSS classes reused verbatim.** The `.card`, `.btn-*`, `.input`, `.label`, `.nav-link`, `.nav-link-active`, `.badge-*`, `.stat-card` class system is copied from OfflineBudget's `index.css` without modification. No new design system invented.
- **`@anthropic-ai/sdk` for Claude.** Model `claude-sonnet-4-6`. Prompt caching on the leadership system prompt.
- **No auth libraries beyond `bcryptjs` and `jose`.** Single-user passphrase → bcrypt hash. JWT via jose. No OAuth, no Passport, no Clerk.
- **AES-GCM for Claude API key at rest.** Key derivation from passphrase hash; raw key never stored.
- **Share tokens are bcrypt-hashed UUIDs.** Raw token displayed once on creation, never retrievable again.

## Goal

Ship a local web app (`http://localhost:5174`) where a leader configures their mission, priorities, non-negotiables, goals, and reading list once, references the North Star anchor view when losing focus, logs distractions and delegations to build self-awareness over time, uses Claude optionally to generate their morning brief and quarterly review narrative, and shares a read-only team view via a hashed token — with company-confidential items never persisted to disk and never sent to Claude.

## Criteria

### Build & Deploy

- [ ] ISC-1: `bun run dev` from repo root starts both backend (port 3001) and frontend (port 5174) with a single command.
- [ ] ISC-2: TypeScript strict-mode build emits 0 errors on `bun run typecheck` in both `backend/` and `frontend/`.
- [ ] ISC-3: `curl http://localhost:3001/health` returns HTTP 200 with `{"status":"ok"}`.
- [ ] ISC-4: `http://localhost:5174` returns HTTP 200 with HTML containing `<title>Meridian</title>`.
- [ ] ISC-5: `bun run migrate` creates all required SQLite tables without error; `bun run migrate` a second time is idempotent (no error, no duplicate tables).
- [ ] ISC-6: `data/meridian.db` is listed in `.gitignore` at repo root.
- [ ] ISC-7: `.env.example` exists at repo root and lists all supported environment variables with descriptions.
- [ ] ISC-8: `README.md` exists at repo root with project description, quick-start section, and feature list.

### Auth

- [ ] ISC-9: `POST /auth/setup` with a passphrase creates `app_user` row and returns a JWT; calling it a second time returns HTTP 409.
- [ ] ISC-10: `POST /auth/login` with the correct passphrase returns a JWT with `exp` 24 hours from now.
- [ ] ISC-11: `POST /auth/login` with an incorrect passphrase returns HTTP 401.
- [ ] ISC-12: `GET /auth/me` with a valid JWT returns `{"id":1,"setup_complete":true}`.
- [ ] ISC-13: `GET /auth/me` with no Authorization header returns HTTP 401.
- [ ] ISC-14: `GET /auth/me` with an expired JWT returns HTTP 401.
- [ ] ISC-15: Visiting `http://localhost:5174` when not logged in redirects to `/login`.
- [ ] ISC-16: Visiting `http://localhost:5174` after setup-not-yet-complete redirects to `/setup`.
- [ ] ISC-17: The passphrase is stored as a bcrypt hash (cost ≥12) — `SELECT passphrase_hash FROM app_user` starts with `$2b$` or `$2a$`.

### Profile & Setup Wizard

- [ ] ISC-18: First-run setup wizard presents at `/setup` and collects: display name, title, organization, role summary.
- [ ] ISC-19: Setup wizard completion redirects to `/checkin` (morning brief page).
- [ ] ISC-20: `GET /profile` returns the stored profile including all fields from `PUT /profile`.
- [ ] ISC-21: `PUT /profile` with valid body updates all profile fields and returns 200.
- [ ] ISC-22: Profile fields are visible and pre-populated in the Settings page for editing.

### North Star Dashboard

- [ ] ISC-23: The North Star page (`/north-star`) renders a full-bleed dark-slate card with mission sentence, top priorities, and non-negotiables.
- [ ] ISC-24: `GET /north-star` returns the stored north star configuration including `mission_sentence`, `top_priorities`, `theme_word`.
- [ ] ISC-25: `PUT /north-star` with valid body persists the update and returns 200.
- [ ] ISC-26: The North Star page has a Print/PDF button that triggers `window.print()`.
- [ ] ISC-27: In `@media print` the sidebar is hidden and the North Star card fills the page.
- [ ] ISC-28: The North Star page has a Share button that opens the team sharing flow.
- [ ] ISC-29: `POST /north-star/generate` with a configured Claude API key returns a synthesized mission sentence string and returns HTTP 200.
- [ ] ISC-30: `POST /north-star/generate` with no API key configured returns HTTP 503 with `{"error":"Claude API key not configured"}`.

### Goals

- [ ] ISC-31: `POST /goals` with `category: "work"` persists a goal row and returns the created goal with `id`.
- [ ] ISC-32: `POST /goals` with `category: "personal"` persists a goal row.
- [ ] ISC-33: `POST /goals` with `category: "idp"` persists a goal row.
- [ ] ISC-34: `GET /goals` returns all non-confidential goals (those stored in SQLite).
- [ ] ISC-35: `PUT /goals/:id` updates the goal and returns the updated record.
- [ ] ISC-36: `DELETE /goals/:id` removes the goal row and returns HTTP 204.
- [ ] ISC-37: The Goals page groups goals under three tab labels: Work, Personal, IDP.
- [ ] ISC-38: Each goal card displays: title, status badge, target date (if set), and "why" text (if set).
- [ ] ISC-39: `POST /goals` with `is_confidential: true` does NOT insert a row in SQLite — `SELECT count(*) FROM goal WHERE title = '<confidential title>'` returns 0.
- [ ] ISC-40: A confidential goal created in the current session is returned by `GET /goals` (from session store) and renders with a lock badge.
- [ ] ISC-41: After server restart, a previously-created confidential goal is gone — it does not reappear in `GET /goals`.
- [ ] ISC-42: `linked_book_ids` on a goal persists as a JSON array and round-trips correctly through GET.

### Priorities

- [ ] ISC-43: `POST /priorities` with `horizon: "quarterly"` persists a priority and returns 201 with `id`.
- [ ] ISC-44: `POST /priorities` with `horizon: "monthly"` persists a priority.
- [ ] ISC-45: `POST /priorities` with `horizon: "annual"` persists a priority.
- [ ] ISC-46: `GET /priorities` returns all non-confidential priorities grouped by horizon in the response body.
- [ ] ISC-47: `PUT /priorities/:id/verify-boss` with `{note: "Per 1:1 May 12"}` sets `boss_verified: true`, `boss_verified_at`, `boss_verified_note` and returns 200.
- [ ] ISC-48: The Priorities page renders priorities in three sections: Annual, Quarterly, Monthly.
- [ ] ISC-49: Each priority card shows a status badge (`on_track`=green, `at_risk`=amber, `blocked`=red, `complete`=blue).
- [ ] ISC-50: Each priority card shows a lock icon: gray when `boss_verified: false`, green when `boss_verified: true`.
- [ ] ISC-51: When a priority's status is changed and `boss_verified` is false, a confirmation modal appears asking to verify boss direction.
- [ ] ISC-52: `POST /priorities` with `is_confidential: true` does NOT insert a row in SQLite.
- [ ] ISC-53: Priorities can be reordered within a horizon; `sort_order` persists via `PUT /priorities/:id`.
- [ ] ISC-54: `DELETE /priorities/:id` removes the priority and returns HTTP 204.

### Non-Negotiables

- [ ] ISC-55: `POST /non-negotiables` persists a non-negotiable with `category`, `time_block`, `recurrence`.
- [ ] ISC-56: `GET /non-negotiables` returns all non-negotiables including inactive ones.
- [ ] ISC-57: `PUT /non-negotiables/:id` with `{is_active: false}` soft-deactivates without deleting.
- [ ] ISC-58: `DELETE /non-negotiables/:id` removes the row and returns HTTP 204.
- [ ] ISC-59: The Non-Negotiables page renders each item with its category icon, time block, and recurrence label.
- [ ] ISC-60: The North Star card's "Non-Negotiables" section auto-generates from the `is_active: true` non-negotiables in the DB.

### Books & Reading List

- [ ] ISC-61: `POST /books` persists a book with `title`, `author`, `status: "want"`.
- [ ] ISC-62: `PUT /books/:id` with `{status: "reading"}` updates the status and sets `started_at` if not already set.
- [ ] ISC-63: `PUT /books/:id` with `{status: "done"}` updates status and sets `finished_at`.
- [ ] ISC-64: `GET /books` returns all books with `status`, `rating`, `linked_goal_ids`.
- [ ] ISC-65: `DELETE /books/:id` removes the book and returns HTTP 204.
- [ ] ISC-66: The Books page renders three columns: Want / Reading / Done.
- [ ] ISC-67: Each book card shows linked goals as colored chips when `linked_goal_ids` is non-empty.
- [ ] ISC-68: `POST /books/reading-plan` with API key configured returns an ordered array of `{book_id, reasoning}` objects.
- [ ] ISC-69: `POST /books/reading-plan` with no API key returns HTTP 503.
- [ ] ISC-70: The Books page displays the reading plan as an ordered numbered list above the kanban columns when a plan has been generated.

### Leadership Insights

- [ ] ISC-71: At DB migration time, the `insight` table is seeded with ≥40 entries covering all four source books (Radical Candor, Multipliers, Leading from the Middle, Make Your Bed).
- [ ] ISC-72: `GET /insights/today` returns exactly one insight for the current calendar date; calling it multiple times on the same day returns the same insight.
- [ ] ISC-73: `GET /insights/today` on a new date returns a different insight (different `id`) from yesterday's.
- [ ] ISC-74: `PUT /insights/:id/dismiss` sets `dismissed: true` on the `daily_insight` row; the dismissed insight is excluded from future `GET /insights/today` rotation.
- [ ] ISC-75: `PUT /insights/:id/respond` with `{response: "text"}` saves the user's reflection to `daily_insight.user_response`.
- [ ] ISC-76: The Insights page renders today's featured insight pinned at top with `concept_name`, `body`, and `prompt_question` highlighted.
- [ ] ISC-77: The Insights page renders all insights browsable by book section below the featured insight.

### Morning Check-in

- [ ] ISC-78: `GET /checkin/today` returns the today's check-in record or `{"exists": false}` if not yet created.
- [ ] ISC-79: `POST /checkin` with `{q1_intention, q2_blocker, q3_anchors}` creates a check-in record for today and returns 201.
- [ ] ISC-80: `POST /checkin` on the same calendar date as an existing check-in updates (upserts) rather than creating a duplicate.
- [ ] ISC-81: After login, if today's check-in is not complete, the app redirects to `/checkin`.
- [ ] ISC-82: The check-in page renders three labeled question fields in sequence with smooth keyboard-tab flow.
- [ ] ISC-83: `POST /checkin/brief` with API key configured returns a streaming SSE response with a 3-paragraph morning brief.
- [ ] ISC-84: `POST /checkin/brief` with no API key returns HTTP 503.
- [ ] ISC-85: The morning brief is displayed below the three questions after generation and stored in `daily_checkin.ai_brief`.

### Distraction Log

- [ ] ISC-86: `POST /distractions` persists a distraction entry with `type`, `description`, `estimated_minutes`, optional `priority_displaced`.
- [ ] ISC-87: `GET /distractions` with `?from=YYYY-MM-DD&to=YYYY-MM-DD` returns distraction entries in that date range.
- [ ] ISC-88: `PUT /distractions/:id` with `{was_necessary: true}` updates the reflection flag.
- [ ] ISC-89: `DELETE /distractions/:id` removes the entry and returns HTTP 204.
- [ ] ISC-90: `GET /distractions/report` returns weekly totals grouped by `type` as `{type: string, total_minutes: number}[]`.
- [ ] ISC-91: The Distractions page has a quick-entry form at the top with type dropdown, description field, and minute estimate.
- [ ] ISC-92: The Distractions page renders a bar chart (SVG) showing this week's distraction hours by type.
- [ ] ISC-93: The Distractions page shows a comparison line "This week vs last week" in minutes.

### Delegation Tracker

- [ ] ISC-94: `POST /delegation` persists a delegation item with `title`, `delegated_to`, `context`, `expected_by`, `status: "active"`.
- [ ] ISC-95: `GET /delegation` returns all delegation items with their current `status`.
- [ ] ISC-96: `PUT /delegation/:id` with `{status: "complete", outcome_notes: "..."}` updates the item.
- [ ] ISC-97: `DELETE /delegation/:id` removes the item and returns HTTP 204.
- [ ] ISC-98: The Delegation page renders active delegations grouped by `status` with the delegated-to name and expected date prominent.
- [ ] ISC-99: Each delegation card shows days until `expected_by` with amber highlight when ≤3 days away.

### Energy Windows

- [ ] ISC-100: `POST /energy-windows` persists an energy window with `label`, `energy_type`, `days`, `start_time`, `end_time`.
- [ ] ISC-101: `GET /energy-windows` returns all energy windows including inactive.
- [ ] ISC-102: `PUT /energy-windows/:id` with `{is_active: false}` deactivates the window without deleting.
- [ ] ISC-103: The Energy page renders a weekly schedule grid showing active energy windows by day and time range.

### Team Sharing

- [ ] ISC-104: `POST /team/tokens` creates a share token; returns the raw UUID once and `{token_hash, label, id}`.
- [ ] ISC-105: The raw token from `POST /team/tokens` is never returned again by any subsequent API call.
- [ ] ISC-106: `GET /team/tokens` returns a list of `{id, label, created_at, expires_at, is_active}` — never the raw token.
- [ ] ISC-107: `DELETE /team/tokens/:id` sets `is_active: false` and returns HTTP 204.
- [ ] ISC-108: `GET /team/view/:token` with a valid active token returns HTTP 200 with JSON containing north star, non-confidential priorities, non-confidential goals, and books.
- [ ] ISC-109: `GET /team/view/:token` with an invalid token returns HTTP 404.
- [ ] ISC-110: `GET /team/view/:token` with a deactivated token returns HTTP 403.
- [ ] ISC-111: The public `/shared/:token` frontend page renders the North Star card, priorities, goals, and books for anyone with the link — no login required.
- [ ] ISC-112: The public shared page does not display any item with `is_confidential: true` (those items are not in SQLite and cannot appear).

### Confidentiality Architecture

- [ ] ISC-113: `POST /goals` with `{is_confidential: true, title: "X"}` returns 201 with the created object, but `SELECT count(*) FROM goal WHERE title='X'` on the SQLite DB returns 0.
- [ ] ISC-114: `GET /goals` returns confidential goals from the session store (not SQLite) with `is_confidential: true` flag and a unique `id` (negative integer or UUID) distinct from SQLite IDs.
- [ ] ISC-115: Confidential goals are absent from `GET /goals` after server restart.
- [ ] ISC-116: `POST /priorities` with `{is_confidential: true}` follows the same pattern as ISC-113/114/115 for priorities.
- [ ] ISC-117: `POST /claude/chat` context assembly (in `claude.service.ts → buildContext()`) does not include any item from the session store — verified by reading the function source.
- [ ] ISC-118: The team share endpoint `GET /team/view/:token` does not call `getConfidentialItems()` — reads from SQLite only — verified by reading the router source.
- [ ] ISC-119: When a user creates a confidential item, a banner appears: "Confidential items are session-only and will not survive a server restart."

### Claude Integration

- [ ] ISC-120: The Claude API key can be entered in Settings, validated (via a test call to `/v1/models`), and stored AES-GCM encrypted in `app_user.claude_api_key_encrypted`.
- [ ] ISC-121: `claude.service.ts` reads the decrypted key from the DB; never reads `CLAUDE_API_KEY` env var directly in the service layer (env var is only used as a fallback in `config.ts`).
- [ ] ISC-122: All Claude calls use `model: "claude-sonnet-4-6"` — verifiable by reading `claude.service.ts`.
- [ ] ISC-123: The system prompt sent on every Claude call includes the user's `display_name`, `title`, and `organization` — verifiable by reading `buildContext()`.
- [ ] ISC-124: `buildContext()` excludes all session-store confidential items — verified by unit inspection.
- [ ] ISC-125: `POST /claude/chat` parses the user's natural-language message and returns `{action, data, confirmation_message}` or `{action: "clarify", question}`.
- [ ] ISC-126: The ChatInput component displays a preview card with parsed `data` before calling the real CRUD endpoint — Claude never writes directly to the DB.
- [ ] ISC-127: Every AI-feature endpoint returns HTTP 503 with `{"error":"Claude API key not configured"}` when no key is set, with no unhandled exception.

### Quarterly Review

- [ ] ISC-128: `POST /review-periods` with `{label, start_date, end_date}` creates a review period row.
- [ ] ISC-129: `GET /review-periods` returns all review periods with `label`, `start_date`, `end_date`, `generated_at`, and a boolean `has_narrative`.
- [ ] ISC-130: `POST /review-periods/:id/generate` with API key configured calls Claude with context scoped to `start_date..end_date` (completed priorities, goal diffs, delegation outcomes, distraction report, books finished, insights responded-to) and stores the result in `generated_narrative`.
- [ ] ISC-131: `POST /review-periods/:id/generate` stores the narrative and returns it; a subsequent `GET /review-periods/:id` returns `generated_narrative` without regenerating.
- [ ] ISC-132: The Review page renders the generated narrative as structured Markdown with sections: Executive Summary, Priority Outcomes, Goal Progress, Team Impact, Time Patterns, Leadership Growth, What Changed and Why.
- [ ] ISC-133: The Review page has an Export button that downloads the narrative as a `.md` file.

### Anti-criteria

- [ ] ISC-134: Anti: The Claude API key is never logged to stdout, stderr, or any file — `grep -r "claude_api_key\|sk-ant" backend/src/ --include="*.ts" -l` returns no files that print the key value.
- [ ] ISC-135: Anti: `GET /team/view/:token` does not require a JWT Authorization header — it is intentionally public for the share use case.
- [ ] ISC-136: Anti: No route bypasses the `auth.middleware.ts` check on any non-public endpoint — all routers except `/auth/*` and `/team/view/:token` require a valid JWT.
- [ ] ISC-137: Anti: `npm` or `npx` does not appear in any `package.json` script, `Makefile`, or `README.md` — only `bun` and `bunx`.
- [ ] ISC-138: Anti: Python files (`.py`) do not exist anywhere in the `meridian/` repo.
- [ ] ISC-139: Anti: Confidential item titles or bodies do not appear in any SQLite table row — `SELECT * FROM goal UNION SELECT * FROM priority` contains no confidential content from the current session.

## Test Strategy

| ISC | Type | Check | Threshold | Tool |
|-----|------|-------|-----------|------|
| ISC-1 | functional | `bun run dev` exits without error; both ports open | 200 on both | Bash + curl |
| ISC-2 | build | `bun run typecheck` exits 0 | 0 TS errors | Bash |
| ISC-3 | api | `curl http://localhost:3001/health` | HTTP 200, `{"status":"ok"}` | curl |
| ISC-4 | ui | `curl http://localhost:5174` | HTTP 200, `<title>Meridian</title>` | curl |
| ISC-5 | db | `bun run migrate` twice; check tables | idempotent, all tables present | Bash + sqlite3 |
| ISC-9–17 | auth | POST /auth/setup then /auth/login; inspect JWT | correct status codes and JWT shape | curl |
| ISC-18–22 | ui+api | Setup wizard flow; GET /profile | fields round-trip | Interceptor + curl |
| ISC-23–30 | ui+api | North Star page render; GET/PUT /north-star | visual check + JSON match | Interceptor + curl |
| ISC-31–42 | api+db | CRUD goals; confidential goal SQL check | status codes + SQLite verification | curl + sqlite3 |
| ISC-43–54 | api+ui | CRUD priorities; boss-verified flow | status codes + modal appearance | curl + Interceptor |
| ISC-55–60 | api+ui | CRUD non-negotiables; North Star auto-update | status codes + UI render | curl + Interceptor |
| ISC-61–70 | api+ui | CRUD books; reading plan generation | status codes + kanban render | curl + Interceptor |
| ISC-71–77 | db+api+ui | Seed count; daily rotation; dismiss | ≥40 rows; different ID next day | sqlite3 + curl |
| ISC-78–85 | api+ui | Check-in CRUD; redirect on login; brief SSE | 201, redirect, streaming response | curl + Interceptor |
| ISC-86–93 | api+ui | Distraction CRUD; report; bar chart | status codes + SVG renders | curl + Interceptor |
| ISC-94–99 | api+ui | Delegation CRUD; days-until highlight | status codes + amber badge | curl + Interceptor |
| ISC-100–103 | api+ui | Energy window CRUD; schedule grid | status codes + grid render | curl + Interceptor |
| ISC-104–112 | api+ui | Share token lifecycle; public view | token not re-returned; public page renders | curl + Interceptor |
| ISC-113–119 | db+api | Confidential item SQL verify; session disappears after restart | 0 rows in SQLite | sqlite3 + curl |
| ISC-120–127 | api+code | API key store/retrieve; source read for model name | encrypted in DB; model string matches | Read + curl |
| ISC-128–133 | api+ui | Review period CRUD; narrative generation; export | narrative stored; md file downloads | curl + Interceptor |
| ISC-134–139 | code+db | Anti-criteria source and DB checks | grep returns 0 matches | Bash + sqlite3 |

## Features

| Name | Description | Satisfies | Depends On | Parallelizable |
|------|-------------|-----------|------------|----------------|
| Phase0-Scaffold | Monorepo init, Hono backend, React frontend, auth, SQLite migrations, health endpoint | ISC-1–8, ISC-9–17 | none | false |
| Phase1-CoreAnchor | Profile setup wizard, North Star display, Non-Negotiables CRUD, Layout + nav | ISC-18–22, ISC-23–30, ISC-55–60 | Phase0-Scaffold | false |
| Phase2-PrioritiesGoals | Priorities with horizon grouping + boss-verified workflow; Goals with category tabs; confidentiality flag + session store | ISC-31–54, ISC-113–119 | Phase1-CoreAnchor | false |
| Phase3-BooksInsights | Books CRUD (kanban), insight seed + daily rotation, reflection input | ISC-61–77 | Phase2-PrioritiesGoals | true |
| Phase4-ClaudeIntegration | Settings API key; claude.service.ts; mission generation; ChatInput; chat-to-data | ISC-120–127, ISC-29–30, ISC-68–69, ISC-83–84 | Phase2-PrioritiesGoals | false |
| Phase5-DailyWorkflow | Morning check-in, distraction log + report, Claude morning brief | ISC-78–93 | Phase4-ClaudeIntegration | false |
| Phase6-TeamDelegationEnergy | Share token CRUD; public shared view; delegation tracker; energy windows; book-to-goal linking | ISC-94–112 | Phase2-PrioritiesGoals | true |
| Phase7-Polish | Reading plan AI; book recommendations; coaching question; print stylesheet; dark mode; YAML import; docs suite | ISC-70, ISC-137–138, ISC-134–136 | Phase6-TeamDelegationEnergy | false |
| Phase8-QuarterlyReview | ReviewPeriod model + CRUD; Claude synthesis; review page; narrative export | ISC-128–133 | Phase5-DailyWorkflow | false |

## Decisions

- 2026-05-15: **Hono on Bun for backend** — OfflineBudget uses FastAPI (Python). Meridian switches to Hono (TypeScript) for a unified TypeScript monorepo and to keep the runtime consistent. Trade-off: less ecosystem maturity than FastAPI, but Hono is production-ready and the Bun mandate eliminates Python.
- 2026-05-15: **Session store for confidential items** — Storing confidential items only in server-side RAM (Map keyed by JWT ID) means they disappear on server restart. Accepted: user is warned on creation. Alternative (encrypt + store in SQLite) was rejected because the classification is "company confidential" — the right model is "never persisted," not "persisted but protected."
- 2026-05-15: **Claude parses, app writes** — Chat-to-data flow uses Claude only for NLP extraction. The structured action is previewed and confirmed by the user before any CRUD call. This preserves user agency and prevents prompt-injection from writing bad data to the DB.
- 2026-05-15: **bcrypt + jose for auth** — Single-user local app. Full OAuth/session libraries are overkill. bcryptjs for passphrase hashing (cost 12), jose for JWT (HS256, 24h expiry).
- 2026-05-15: **OfflineBudget CSS verbatim reuse** — Confirmed by reading OfflineBudget's `frontend/src/index.css`. All class utilities (.card, .btn-*, .input, .label, .nav-link, .badge-*) are Tailwind @layer components — portable without modification. This saves a full design sprint.
- 2026-05-15: **Insight seeding at migrate time** — Leadership insights (~50 entries) are pre-seeded in the migration, not loaded from external sources. No live Claude calls for routine daily display. Rotation uses `day-of-year mod total_undismissed` — deterministic per day.
- 2026-05-15: **ISC count is 139** — E4 soft floor is ≥128. Achieved 139 atomic ISCs across all twelve domain areas. All have nameable single-tool probes.

## Changelog

*(Empty at project start. Populated during LEARN phase with conjecture/refuted-by/learned/criterion-now entries.)*

## Verification

*(Empty at project start. Populated during VERIFY phase with per-ISC evidence.)*
