import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type CheckinRow = {
  id: number
  date: string
  q1_intention: string
  q2_blocker: string | null
  q3_anchors: string | null
  ai_brief: string | null
  completed_at: string | null
  created_at: string
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/today', (c) => {
  const today = new Date().toISOString().slice(0, 10)
  const row = db.query('SELECT * FROM daily_checkin WHERE date = ?').get(today) as CheckinRow | null

  if (!row) {
    db.run("INSERT OR IGNORE INTO daily_checkin (date) VALUES (?)", [today])
    const created = db.query('SELECT * FROM daily_checkin WHERE date = ?').get(today) as CheckinRow
    return c.json(created)
  }
  return c.json(row)
})

router.put('/today', async (c) => {
  const today = new Date().toISOString().slice(0, 10)
  const body = await c.req.json() as {
    q1_intention?: string
    q2_blocker?: string | null
    q3_anchors?: string | null
    ai_brief?: string | null
    completed?: boolean
  }

  const allowed = ['q1_intention', 'q2_blocker', 'q3_anchors', 'ai_brief'] as const
  const sets: string[] = allowed.filter(k => k in body).map(f => `${f} = ?`)
  const values: (string | null)[] = allowed.filter(k => k in body).map(f => (body as Record<string, string | null | undefined>)[f] ?? null)

  if (body.completed) {
    sets.push("completed_at = datetime('now')")
  }

  if (sets.length === 0) return c.json({ error: 'No fields to update' }, 400)
  values.push(today)

  db.run(`UPDATE daily_checkin SET ${sets.join(', ')} WHERE date = ?`, values)
  const updated = db.query('SELECT * FROM daily_checkin WHERE date = ?').get(today) as CheckinRow
  return c.json(updated)
})

export { router as checkinRouter }
