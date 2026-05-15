# Meridian — Setup Guide

A step-by-step guide to getting Meridian running on your machine. No technical background assumed.

---

## What you need

- A Mac, Linux machine, or Windows with WSL2
- About 10 minutes
- Optionally: an Anthropic API key (for AI features)

---

## Step 1 — Install Bun

Bun is the JavaScript runtime Meridian runs on. Open a terminal and run:

```bash
curl -fsSL https://bun.sh/install | bash
```

Close and reopen your terminal, then verify it worked:

```bash
bun --version
```

You should see a version number (1.x or higher).

---

## Step 2 — Clone the repository

```bash
git clone https://github.com/your-username/meridian.git
cd meridian
```

Or download and unzip the release package if you received it that way.

---

## Step 3 — Create your environment file

```bash
cp .env.example .env
```

Open `.env` in any text editor. You'll see three values to fill in:

```
PORT=3001
JWT_SECRET=your-secret-here
ENCRYPTION_SALT=your-salt-here
```

- **PORT**: Leave as `3001` unless something else is already using that port.
- **JWT_SECRET**: A random string used to sign login tokens. Generate one:
  ```bash
  openssl rand -base64 32
  ```
  Paste the output as the value. Keep this private.
- **ENCRYPTION_SALT**: Another random string, used to encrypt your Claude API key at rest. Generate a second one the same way.

---

## Step 4 — Install dependencies

```bash
bun install
```

---

## Step 5 — Start Meridian

```bash
bun run dev
```

This starts both the backend (port 3001) and the frontend dev server (port 5174) together.

Open your browser to: **http://localhost:5174**

---

## Step 6 — First-run setup

On first launch, Meridian shows a setup screen. You'll:

1. Create your passphrase — the only password to the system. Choose something you'll remember; there's no recovery option if you forget it.
2. Fill in your profile: name, title, organization, role summary.

That's it. You'll land on the morning check-in page.

---

## Step 7 (optional) — Add a Claude API key

Claude integration enables:
- Mission sentence generation
- Morning brief (AI-generated from your check-in answers)
- Book reading plan ordering
- Book recommendations
- Weekly coaching question
- Quarterly review narrative

To add your key:

1. Go to **Settings** in the sidebar.
2. Paste your Anthropic API key (starts with `sk-ant-`).
3. Click **Save Key** — it's validated and encrypted before saving.

Don't have a key? Get one at [console.anthropic.com](https://console.anthropic.com). All Claude features degrade gracefully without one — the app is fully usable without AI.

---

## Running in production (optional)

For persistent background running (not dev mode):

```bash
# Build the frontend
bun run build

# Serve the frontend static files and run backend
# The backend already serves from port 3001
# Point a reverse proxy (nginx, Caddy) at it if desired

# Start backend only in production mode
cd backend && bun run start
```

For a simple single-machine setup, the dev server is sufficient.

---

## Stopping Meridian

Press `Ctrl+C` in the terminal where `bun run dev` is running.

---

## Data location

Your data lives in `data/meridian.db` — a single SQLite file. Back this up periodically. It contains everything except:
- Confidential items (held in memory only, not written to disk)
- Your Claude API key plaintext (encrypted at rest in the DB)

---

## Troubleshooting

**Port 3001 already in use:**
```bash
lsof -ti :3001 | xargs kill -9
```

**Frontend won't load:**
Make sure both the backend and frontend started. `bun run dev` starts both; watch for error output.

**Forgot passphrase:**
There is no recovery. Delete `data/meridian.db` to start fresh (all data will be lost).

**Claude features not working:**
Go to Settings and verify your API key is configured. The key status shows "API Key Configured" when set.
