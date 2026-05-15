# Changelog

All notable changes to Meridian are documented here. Format: [semantic version] — date.

---

## [1.0.0] — 2026-05-15

### Added

- Reading plan AI: `POST /claude/reading-plan` orders "want to read" books by goal and priority relevance
- Book recommendations: `POST /claude/recommend-books` suggests 3-5 books matched to active goals and IDP
- Weekly coaching question: `POST /claude/coaching-question` generates a pointed question based on distraction patterns
- Quarterly Review: `ReviewPeriod` CRUD (`GET/POST/DELETE /review-periods`) with `POST /review-periods/:id/generate` — Claude synthesizes completed priorities, goal progress, delegation outcomes, distraction patterns, books finished, and insight reflections into a structured Markdown narrative
- Quarterly Review page with period list sidebar, generate/regenerate, and Markdown export
- Quarterly Review link in sidebar nav
- `docs/SETUP.md` — step-by-step setup for non-technical users
- `docs/USER_GUIDE.md` — how to use every feature
- `docs/PRIVACY.md` — what's stored, what leaves the machine, how to delete data
- `docs/ARCHITECTURE.md` — monorepo structure, API routes, data model, patterns for adding new domains

---

## [0.7.0] — 2026-05-15

### Added

- Team sharing: `GET/POST/DELETE /team/tokens` — bcrypt-hashed share token CRUD
- Public read-only view: `GET /shared/:token` — no auth required, pulls profile + north star + non-confidential priorities/goals/books/non-negotiables; updates `last_accessed_at` on each visit
- Delegation tracker: `GET/POST/PUT/DELETE /delegation` — items with status workflow (active → checking_in → complete → returned), check-in date tracking, goal linking
- Energy windows: `GET/POST/PUT/DELETE /energy-windows` — label, energy type, time range, day-of-week selector
- Team page: share link creation with one-time display + copy button, token list with revoke
- Delegation page: item cards with status badges, edit modal, one-click check-in, active/all toggle
- Energy page: window list sorted by start time, create/edit modal with day picker and type chips
- Shared page: public North Star poster + goals + books view (no auth, no sidebar)
- `ShareToken`, `DelegationItem`, `EnergyWindow` types in api/client.ts

---

## [0.6.0] — 2026-05-15

### Added

- Daily check-in: `GET/PUT /checkin/today` with `INSERT OR IGNORE` auto-create for today's row
- Distraction log: `GET/POST/DELETE /distractions` with optional `?since=` date filter
- Distraction weekly report: `GET /distractions/report` — sum of minutes and count grouped by type for the past 7 days
- `DailyCheckin.tsx`: 3-question form, Claude SSE morning brief with streaming display, save without brief, skip to North Star
- `Distractions.tsx`: quick-entry modal, log view with type badges, weekly bar chart report
- `DailyCheckin`, `DistractionEntry`, `DistractionReport` types in api/client.ts

---

## [0.5.0] — 2026-05-15

### Added

- Claude API key management: `GET/PUT/DELETE /settings/api-key` — validates with a test call before saving, AES-GCM encrypted at rest
- `POST /claude/generate-mission` — generates a mission sentence from profile context
- `POST /claude/morning-brief` — streaming SSE morning brief (3 paragraphs: anchor, threat, commitment)
- `claude.service.ts`: `getClient()`, `buildContext()`, `generateMissionSentence()`, `streamMorningBrief()`
- Confidentiality firewall in service layer: Claude context never reads from session-store
- Settings page: ApiKeySection with configure/verify/remove flow
- North Star: "✦ Generate with Claude" button with 402 fallback to "Add API key" message
- SSE streaming in frontend: `api.claude.streamMorningBrief()` with ReadableStreamDefaultReader

---

## [0.4.0] — 2026-05-15

### Added

- Books CRUD: `GET/POST/PUT/DELETE /books` — kanban by status (want/reading/done), linked_goal_ids JSON, sort_order
- Insights daily rotation: `GET /insights/today` — fetches all insights, finds first unseen (shuffled), falls back to least-recently-seen; filters in JS to avoid dynamic NOT IN SQL
- `PUT /insights/today/dismiss` — marks today's insight dismissed
- `PUT /insights/today/respond` — saves reflection text
- `GET /insights` — full library with optional `?book=` filter
- `Books.tsx`: kanban board with drag-free status buttons, rating stars, notes textarea
- `Insights.tsx`: daily card with reflection prompt, dismiss, all-insights list

---

## [0.3.0] — 2026-05-15

### Added

- Priorities CRUD: `GET/POST/PUT/DELETE /priorities` — horizon grouping, sort_order, `PUT /priorities/:id/verify-boss`
- Goals CRUD: `GET/POST/PUT/DELETE /goals` — category filter (`?category=work|personal|idp`), linked_book_ids JSON
- Confidential path: priorities and goals marked `is_confidential=true` are stored in session-store only, never SQLite
- Confidential GET: merges SQLite rows with session-store items (negative IDs for in-memory items)
- `Priorities.tsx`: horizon tabs (monthly/quarterly/annual), status badge, boss-verify modal with note input, confidential lock badge
- `Goals.tsx`: category tabs, status cycling, confidential flag, edit modal

---

## [0.2.0] — 2026-05-15

### Added

- Profile CRUD: `GET/PUT /profile` — dynamic field update pattern with typed Binding arrays
- North Star CRUD: `GET/PUT /north-star` — top_priorities stored as JSON, parsed on response
- Non-Negotiables CRUD: `GET/POST/PUT/DELETE /non-negotiables` — soft-delete (is_active=0), custom_days JSON
- `NorthStar.tsx`: dark-slate poster card, inline edit modal, `@media print` stylesheet (hides sidebar, full-page poster)
- `NonNegotiables.tsx`: list with recurrence badges, create/edit modal with custom day picker
- `Settings.tsx`: profile form (name, title, org, team size, role summary, manager)
- Sidebar nav with lucide-react icons

---

## [0.1.0] — 2026-05-15

### Added

- Monorepo scaffold: Bun workspaces with `backend/` (Hono + TypeScript) and `frontend/` (React 19 + Vite + Tailwind)
- SQLite database with 16 tables covering all Meridian domains (goals, priorities, non-negotiables, books, insights, checkins, distractions, delegation, energy windows, review periods, share tokens)
- 12 pre-seeded leadership insights from Radical Candor, Multipliers, Leading from the Middle, and Make Your Bed
- Auth system: bcrypt passphrase hashing, JWT signing/verification via jose, AES-GCM API key encryption
- Session store for confidential items (in-memory only, never persisted to SQLite)
- `POST /auth/setup` — first-run passphrase creation
- `POST /auth/login` — passphrase verification and JWT issuance
- `GET /auth/me` — session validation
- `POST /auth/logout` — session cleanup including confidential item purge
- `GET /health` — backend health check
- CORS configured for `http://localhost:5174`
- React frontend: Login page, Setup wizard (2-step), Daily Checkin placeholder, North Star placeholder
- Sidebar layout with all 12 nav items (Coming Soon placeholders for phases 1–8)
- `PrivateRoute` redirect guard
- README with quick-start, feature list, project structure, troubleshooting, roadmap
- `.env.example` with all environment variable documentation
- ISA.md with 139 ISCs covering the full project ideal state
