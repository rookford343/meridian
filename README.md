# Meridian

A local leadership clarity tool — your mission, priorities, and non-negotiables on one anchor view you can share with your team.

![Privacy](https://img.shields.io/badge/Data-Local_Only-green?style=flat-square)
![AI](https://img.shields.io/badge/AI-Optional_Claude_API-5865F2?style=flat-square)
![Stack](https://img.shields.io/badge/Stack-Hono_%2B_React_%2B_SQLite-61dafb?style=flat-square)
![License](https://img.shields.io/badge/License-Apache_2.0-blue?style=flat-square)

**[→ Try the live demo](https://rookford343.github.io/meridian/)** — pre-loaded with a sample workspace. Passphrase: `demo`

---

## Key Features

**North Star Dashboard** — A full-bleed anchor view showing your mission sentence, this quarter's top priorities, and your non-negotiables. Printable as a one-page poster. Shareable via a read-only link your team can bookmark.

**Goals and IDP** — Track work goals, personal goals, and Individual Development Plan goals with target dates, success criteria, and connections to the books that informed them.

**Priorities with Boss Verification** — Monthly, quarterly, and annual priorities with a built-in verification workflow: when a priority changes, you log confirmation that it was directed by your manager or organization. No more guessing whether that fire drill was actually your job.

**Non-Negotiables** — The things your schedule must protect: family time, workouts, reading, faith. Declared once, visible on the North Star, respected by the system.

**Books and Reading Plan** — A self-managed reading list (want / reading / done) with AI-generated reading plans that order your backlog based on your active goals. Book recommendations based on your IDP and work focus.

**Leadership Insights** — Daily insights from four leadership books (Radical Candor, Multipliers, Leading from the Middle, Make Your Bed) with a reflection prompt. Browse the full library by book.

**Morning Brief** — A three-question daily check-in that grounds you before the fires start. Claude generates a three-paragraph brief from your answers and today's priorities.

**Distraction Log** — Quick-entry when a fire drill pulls you off course. Weekly report shows where your time actually went vs. where it should. Critical for ADD pattern awareness.

**Delegation Tracker** — What you've handed off, to whom, expected by when, and current status. Ties to the Multipliers principle of amplifying your team's capability.

**Quarterly Review** — When review time comes, Claude synthesizes everything since the last review: completed priorities, goal progress, delegation outcomes, distraction patterns, books finished, leadership insights applied. Exports a review-ready narrative you can bring to your 1:1.

**Team Sharing** — A read-only share link (hashed token, displayed once) that shows your North Star, priorities, goals, and reading list. Confidential items are never stored and can never appear in the team view.

**Privacy-First** — All data stays in a local SQLite database on your machine. Items you flag as confidential are never written to disk and never sent to Claude. The AI features are opt-in and require your own API key.

---

## Quick Start

### Requirements

- [Bun](https://bun.sh) 1.1+ (`curl -fsSL https://bun.sh/install | bash`)
- A Claude API key (optional — enables AI features; get one at [console.anthropic.com](https://console.anthropic.com))

### Install and run

```bash
git clone https://github.com/danford/meridian.git
cd meridian
cp .env.example .env
# Edit .env: set JWT_SECRET and ENCRYPTION_SALT (see comments in .env.example)
bun install
bun run dev
```

Open [http://localhost:5174](http://localhost:5174) in your browser.

### First-time setup

1. Navigate to `http://localhost:5174` — you'll be redirected to `/setup`
2. Set a passphrase (protects your local data)
3. Enter your name, title, organization, and a brief role summary
4. You're in — start with the North Star view to set your mission and priorities

### Adding a Claude API key (optional)

Go to **Settings** → enter your Anthropic API key. It's encrypted at rest using AES-GCM. Without it, the app is fully functional — AI buttons are disabled with a clear "Enable AI in Settings" prompt.

---

## Project Structure

```
meridian/
├── backend/                  Hono API server (Bun, TypeScript)
│   └── src/
│       ├── index.ts          Entry point, CORS, route mounting
│       ├── config.ts         Environment variable validation
│       ├── db.ts             SQLite setup, migrations, insight seed
│       ├── auth.ts           bcrypt + jose JWT + AES-GCM helpers
│       ├── session-store.ts  In-memory store for confidential items
│       ├── middleware/       Auth middleware
│       ├── routers/          One file per domain (auth, goals, priorities, …)
│       └── services/         Claude service, insights rotation, reading plan
├── frontend/                 React 19 + Vite + Tailwind
│   └── src/
│       ├── api/client.ts     Typed fetch API client
│       ├── store/auth.ts     Auth context (JWT token management)
│       ├── components/       Layout, NorthStarPoster, ChatInput, InsightCard
│       └── pages/            One file per route
├── data/                     SQLite database (gitignored)
├── docs/                     SETUP.md, USER_GUIDE.md, PRIVACY.md, ARCHITECTURE.md
├── .env.example              Environment variable reference
└── ISA.md                    Project Ideal State Artifact (139 ISCs)
```

---

## Build

```bash
bun run typecheck   # TypeScript strict-mode check (both workspaces)
bun run build       # Production build
bun run migrate     # Run DB migrations manually (also runs on startup)
```

---

## Troubleshooting

**Backend won't start — "Missing required env vars"**
```bash
cp .env.example .env
# Then edit .env and set JWT_SECRET and ENCRYPTION_SALT
```

**Frontend shows blank page**
Check that the backend is running on port 3001. Vite proxies all `/api/*` calls there.

**"Already configured" error on setup**
```bash
rm data/meridian.db
bun run migrate
```

**Confidential items disappeared after restart**
This is expected. Confidential items are stored in server-side session RAM only — they never touch the database. See [docs/PRIVACY.md](docs/PRIVACY.md).

---

## License

Copyright © 2026 Daniel (Dan) Ford

Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.

---

## Acknowledgments

Leadership frameworks drawn from: *Radical Candor* (Kim Scott), *Multipliers* (Liz Wiseman), *Leading from the Middle* (Scott Mautz), *Make Your Bed* (Admiral William H. McRaven).

---

## Changelog

**v0.1.0** — Phase 0: Scaffold — Monorepo, auth (passphrase + JWT), SQLite migrations (16 tables), setup wizard

**v0.2.0** — Phase 1: Core Anchor — North Star dashboard (printable poster), Profile CRUD, Non-Negotiables CRUD, sidebar navigation

**v0.3.0** — Phase 2: Priorities and Goals — Priorities with boss-verify workflow, Goals with category tabs, confidential item session-store

**v0.4.0** — Phase 3: Books and Insights — Books kanban (want/reading/done), leadership insight daily rotation, reflection input

**v0.5.0** — Phase 4: Claude Integration — API key (encrypted storage, validation), mission generation, morning brief SSE streaming

**v0.6.0** — Phase 5: Daily Workflow — Morning check-in (3-question form + Claude brief), distraction log + weekly bar chart report

**v0.7.0** — Phase 6: Team, Delegation, Energy — Share token CRUD, public read-only team view, delegation tracker, energy window blocks

**v1.0.0** — Phase 7: Full feature set — Reading plan AI, book recommendations, coaching question, quarterly review narrative synthesis + export, full documentation suite

---

*A tool for leaders who need to remember what they're actually there to do.*
