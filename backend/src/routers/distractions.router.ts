import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type DistractionRow = {
  id: number
  date: string
  time_logged: string
  type: 'fire_drill' | 'escalation' | 'meeting_request' | 'context_switch' | 'admin' | 'other'
  description: string
  estimated_minutes: number
  was_necessary: number | null
  priority_displaced: number | null
  created_at: string
}

type DistractionBody = {
  type: DistractionRow['type']
  description: string
  estimated_minutes: number
  was_necessary?: boolean | null
  priority_displaced?: number | null
  date?: string
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const since = c.req.query('since')
  const sql = since
    ? 'SELECT * FROM distraction_entry WHERE date >= ? ORDER BY date DESC, time_logged DESC'
    : 'SELECT * FROM distraction_entry ORDER BY date DESC, time_logged DESC'
  const rows = since
    ? (db.query(sql).all(since) as DistractionRow[])
    : (db.query(sql).all() as DistractionRow[])
  return c.json(rows)
})

router.get('/report', (c) => {
  const today = new Date().toISOString().slice(0, 10)
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const rows = db.query(
    'SELECT type, SUM(estimated_minutes) as total_minutes, COUNT(*) as count FROM distraction_entry WHERE date >= ? GROUP BY type ORDER BY total_minutes DESC'
  ).all(weekAgo) as { type: string; total_minutes: number; count: number }[]

  const totalMinutes = rows.reduce((sum, r) => sum + r.total_minutes, 0)
  const totalCount = rows.reduce((sum, r) => sum + r.count, 0)

  return c.json({ week_start: weekAgo, week_end: today, total_minutes: totalMinutes, total_count: totalCount, by_type: rows })
})

router.post('/', async (c) => {
  const body = await c.req.json() as DistractionBody
  if (!body.type) return c.json({ error: 'type is required' }, 400)
  if (!body.description?.trim()) return c.json({ error: 'description is required' }, 400)
  if (!body.estimated_minutes || body.estimated_minutes < 1) return c.json({ error: 'estimated_minutes must be >= 1' }, 400)

  const today = new Date().toISOString().slice(0, 10)
  const result = db.run(
    `INSERT INTO distraction_entry (date, type, description, estimated_minutes, was_necessary, priority_displaced)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      body.date ?? today,
      body.type,
      body.description.trim(),
      body.estimated_minutes,
      body.was_necessary == null ? null : (body.was_necessary ? 1 : 0),
      body.priority_displaced ?? null,
    ]
  )

  const created = db.query('SELECT * FROM distraction_entry WHERE id = ?').get(result.lastInsertRowid) as DistractionRow
  return c.json(created, 201)
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM distraction_entry WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)
  db.run('DELETE FROM distraction_entry WHERE id = ?', [id])
  return c.json({ ok: true })
})

export { router as distractionsRouter }
