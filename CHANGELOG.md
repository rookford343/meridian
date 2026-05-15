# Changelog

All notable changes to Meridian are documented here. Format: [semantic version] — date.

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
