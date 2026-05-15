# Meridian — Privacy & Data

Meridian is a local-first application. Your data stays on your machine.

---

## What is stored locally (SQLite)

Everything you enter in Meridian is stored in `data/meridian.db` — a SQLite file on your machine:

- Your profile (name, title, organization, role summary, manager info)
- North Star (mission, priorities, theme word)
- Goals (all categories, including IDP)
- Priorities (all horizons)
- Non-negotiables
- Books (status, notes, ratings)
- Leadership insights and your reflection responses
- Daily check-in answers and AI-generated briefs
- Distraction log entries
- Delegation items
- Energy windows
- Review period narratives
- Share tokens (as bcrypt hashes — the raw token is never stored)

**This file never leaves your machine** unless you explicitly copy or share it.

---

## What is NEVER stored in SQLite

**Confidential items** — goals and priorities you mark as confidential — are held in server memory only. They exist for as long as the backend process is running. If you stop the server and restart it, confidential items are gone. A banner on the item warns you of this when you create it.

This is by design. Confidential items are never written to the database, which means:
- They can never appear in a share link view
- They can never be sent to Claude
- They leave no trace on disk

**Your Claude API key plaintext** is never stored. It is encrypted with AES-GCM before writing to the database. The key can only be decrypted by the same Meridian instance that encrypted it (using your `ENCRYPTION_SALT` from `.env`).

---

## What leaves your machine

The only data that leaves your machine is what you explicitly send to Claude:

- Profile information (name, title, role summary)
- North Star content (mission, priorities)
- Active goals and priorities
- Non-negotiables
- Book reading status

**Confidential items are never sent to Claude.** This is enforced at the service layer in `claude.service.ts` — the Claude client is constructed without access to the session-store. Even if you have confidential goals or priorities, they cannot reach Claude.

**Share links** let others view a subset of your data. The shared view includes:
- Name and title
- North Star (mission, priorities, non-negotiables)
- Active goals (non-confidential only)
- Books

It never includes: role summary, boss details, distraction logs, delegation items, check-in answers, or any confidential item.

---

## Share tokens

Share tokens are random 32-character strings. The token is shown to you once at creation and never stored in plaintext — only a bcrypt hash is saved to the database. If you lose the token, you cannot recover it; create a new one.

To revoke access, delete the token in the Team section. The link will immediately return "Invalid or expired link."

---

## Deleting your data

To delete everything:
1. Stop Meridian (`Ctrl+C`)
2. Delete `data/meridian.db`
3. Restart — you'll be prompted for first-run setup again

To delete a specific item: use the delete button in the UI. Hard deletes are permanent.

---

## Security of the `.env` file

Your `JWT_SECRET` and `ENCRYPTION_SALT` are in `.env`. Keep this file private:
- Never commit it to a public repository
- The `.gitignore` file already excludes it
- If your `ENCRYPTION_SALT` is compromised, re-encrypt your API key by removing and re-adding it in Settings

---

## No telemetry, no analytics, no accounts

Meridian has no external accounts, no telemetry, no analytics, no crash reporting, and no update checks. It makes no network requests except to the Anthropic API (when you trigger an AI feature).
