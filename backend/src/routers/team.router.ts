import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'
import { hashPassphrase, verifyPassphrase } from '../auth.js'

type ShareTokenRow = {
  id: number
  token_hash: string
  label: string
  created_at: string
  expires_at: string | null
  last_accessed_at: string | null
  is_active: number
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/tokens', (c) => {
  const rows = db.query('SELECT id, label, created_at, expires_at, last_accessed_at, is_active FROM share_token ORDER BY created_at DESC').all() as Omit<ShareTokenRow, 'token_hash'>[]
  return c.json(rows)
})

router.post('/tokens', async (c) => {
  const body = await c.req.json() as { label?: string; expires_at?: string | null }
  if (!body.label?.trim()) return c.json({ error: 'label is required' }, 400)

  const raw = crypto.randomUUID().replace(/-/g, '')
  const hash = await hashPassphrase(raw)

  db.run(
    'INSERT INTO share_token (token_hash, label, expires_at) VALUES (?, ?, ?)',
    [hash, body.label.trim(), body.expires_at ?? null]
  )

  const row = db.query('SELECT id, label, created_at, expires_at, last_accessed_at, is_active FROM share_token WHERE token_hash = ?').get(hash) as Omit<ShareTokenRow, 'token_hash'>
  return c.json({ ...row, token: raw }, 201)
})

router.delete('/tokens/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM share_token WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)
  db.run('DELETE FROM share_token WHERE id = ?', [id])
  return c.json({ ok: true })
})

// Public read-only view — no auth middleware here, uses token param instead
const publicRouter = new Hono()

publicRouter.get('/:token', async (c) => {
  const token = c.req.param('token')
  const allTokens = db.query('SELECT * FROM share_token WHERE is_active = 1').all() as ShareTokenRow[]

  let matched: ShareTokenRow | null = null
  for (const row of allTokens) {
    if (await verifyPassphrase(token, row.token_hash)) {
      matched = row
      break
    }
  }

  if (!matched) return c.json({ error: 'Invalid or expired link' }, 404)
  if (matched.expires_at && new Date(matched.expires_at) < new Date()) {
    return c.json({ error: 'This share link has expired' }, 410)
  }

  db.run("UPDATE share_token SET last_accessed_at = datetime('now') WHERE id = ?", [matched.id])

  const profile = db.query('SELECT display_name, title, organization, role_summary FROM profile WHERE id = 1').get() as { display_name: string; title: string; organization: string; role_summary: string } | null
  const northStar = db.query('SELECT mission_sentence, top_priorities, theme_word FROM north_star WHERE id = 1').get() as { mission_sentence: string; top_priorities: string; theme_word: string | null } | null
  const priorities = db.query("SELECT id, title, horizon, period_label, status, boss_verified, sort_order FROM priority WHERE is_confidential = 0 ORDER BY sort_order").all() as object[]
  const goals = db.query("SELECT id, category, title, description, why, target_date, status FROM goal WHERE is_confidential = 0 AND status = 'active' ORDER BY created_at DESC").all() as object[]
  const books = db.query("SELECT id, title, author, status, rating FROM book ORDER BY sort_order").all() as object[]
  const nonNeg = db.query("SELECT title, category, time_block, recurrence FROM non_negotiable WHERE is_active = 1 ORDER BY id").all() as object[]

  return c.json({
    profile,
    north_star: northStar ? { ...northStar, top_priorities: JSON.parse(northStar.top_priorities || '[]') } : null,
    priorities,
    goals,
    books,
    non_negotiables: nonNeg,
  })
})

export { router as teamRouter, publicRouter as teamPublicRouter }
