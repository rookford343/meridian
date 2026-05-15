import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'
import { generateQuarterlyReview } from '../services/claude.service.js'

type ReviewRow = {
  id: number
  label: string
  start_date: string
  end_date: string
  generated_narrative: string | null
  generated_at: string | null
  created_at: string
}

type ProfileRow = Record<string, unknown>
type NorthStarRow = { top_priorities: string; [key: string]: unknown }

function loadContext() {
  const profile = db.query('SELECT * FROM profile WHERE id = 1').get() as ProfileRow | null
  const nsRaw = db.query('SELECT * FROM north_star WHERE id = 1').get() as NorthStarRow | null
  const northStar = nsRaw
    ? { ...nsRaw, top_priorities: JSON.parse(nsRaw.top_priorities as string) as string[] }
    : null
  const priorities = db.query('SELECT * FROM priority ORDER BY sort_order').all() as Record<string, unknown>[]
  const goals = db.query("SELECT * FROM goal WHERE status = 'active'").all() as Record<string, unknown>[]
  const nonNegotiables = db.query('SELECT * FROM non_negotiable WHERE is_active = 1').all() as Record<string, unknown>[]
  const books = db.query('SELECT * FROM book').all() as Record<string, unknown>[]
  return { profile: profile ?? undefined, northStar: northStar ?? undefined, priorities, goals, nonNegotiables, books }
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const rows = db.query('SELECT * FROM review_period ORDER BY start_date DESC').all() as ReviewRow[]
  return c.json(rows)
})

router.post('/', async (c) => {
  const body = await c.req.json() as { label?: string; start_date?: string; end_date?: string }
  if (!body.label?.trim()) return c.json({ error: 'label is required' }, 400)
  if (!body.start_date) return c.json({ error: 'start_date is required' }, 400)
  if (!body.end_date) return c.json({ error: 'end_date is required' }, 400)

  const result = db.run(
    'INSERT INTO review_period (label, start_date, end_date) VALUES (?, ?, ?)',
    [body.label.trim(), body.start_date, body.end_date]
  )

  const created = db.query('SELECT * FROM review_period WHERE id = ?').get(result.lastInsertRowid) as ReviewRow
  return c.json(created, 201)
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM review_period WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)
  db.run('DELETE FROM review_period WHERE id = ?', [id])
  return c.json({ ok: true })
})

router.post('/:id/generate', async (c) => {
  const id = Number(c.req.param('id'))
  const period = db.query('SELECT * FROM review_period WHERE id = ?').get(id) as ReviewRow | null
  if (!period) return c.json({ error: 'Not found' }, 404)

  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  const ctx = loadContext()

  const scope = {
    completedPriorities: db.query(
      "SELECT title, horizon, period_label, boss_verified_note FROM priority WHERE status = 'complete'"
    ).all() as Record<string, unknown>[],
    activeGoals: db.query(
      "SELECT category, title, why, target_date FROM goal WHERE status = 'active'"
    ).all() as Record<string, unknown>[],
    completedGoals: db.query(
      "SELECT category, title, why FROM goal WHERE status = 'complete'"
    ).all() as Record<string, unknown>[],
    delegationOutcomes: db.query(
      `SELECT title, delegated_to, status, outcome_notes FROM delegation_item WHERE (status = 'complete' OR status = 'returned') AND updated_at >= ?`
    ).all(period.start_date) as Record<string, unknown>[],
    distractionReport: {
      by_type: db.query(
        `SELECT type, SUM(estimated_minutes) as total_minutes, COUNT(*) as count FROM distraction_entry WHERE date >= ? AND date <= ? GROUP BY type ORDER BY total_minutes DESC`
      ).all(period.start_date, period.end_date) as Record<string, unknown>[],
    },
    booksFinished: db.query(
      `SELECT title, author, rating, my_notes FROM book WHERE status = 'done' AND finished_at >= ?`
    ).all(period.start_date) as Record<string, unknown>[],
    insightsResponded: db.query(
      `SELECT i.concept_name, i.book_title, di.user_response FROM daily_insight di JOIN insight i ON di.insight_id = i.id WHERE di.user_response IS NOT NULL AND di.surfaced_on >= ?`
    ).all(period.start_date) as Record<string, unknown>[],
  }

  const narrative = await generateQuarterlyReview(ctx, period.label, scope, token)
  if (!narrative) return c.json({ error: 'Claude API key not configured' }, 402)

  db.run(
    "UPDATE review_period SET generated_narrative = ?, generated_at = datetime('now') WHERE id = ?",
    [narrative, id]
  )

  const updated = db.query('SELECT * FROM review_period WHERE id = ?').get(id) as ReviewRow
  return c.json(updated)
})

export { router as reviewRouter }
