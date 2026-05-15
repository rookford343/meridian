import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'
import { addConfidentialItem, getConfidentialItemsByKind } from '../session-store.js'

type PriorityRow = {
  id: number
  title: string
  horizon: 'monthly' | 'quarterly' | 'annual'
  period_label: string
  status: 'on_track' | 'at_risk' | 'blocked' | 'complete'
  boss_verified: number
  boss_verified_at: string | null
  boss_verified_note: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

type PriorityBody = {
  title: string
  horizon: PriorityRow['horizon']
  period_label?: string
  status?: PriorityRow['status']
  sort_order?: number
  is_confidential?: boolean
}

type Binding = string | number | boolean | null

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  const rows = db.query('SELECT * FROM priority ORDER BY sort_order, id').all() as PriorityRow[]
  const confidential = getConfidentialItemsByKind(token, 'priority').map(i => i.data)
  return c.json([...rows, ...confidential])
})

router.post('/', async (c) => {
  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  const body = await c.req.json() as PriorityBody
  if (!body.title?.trim()) return c.json({ error: 'title is required' }, 400)
  if (!body.horizon) return c.json({ error: 'horizon is required' }, 400)

  if (body.is_confidential) {
    const item = addConfidentialItem(token, 'priority', {
      id: undefined,
      title: body.title.trim(),
      horizon: body.horizon,
      period_label: body.period_label ?? '',
      status: body.status ?? 'on_track',
      boss_verified: 0,
      boss_verified_at: null,
      boss_verified_note: null,
      sort_order: body.sort_order ?? 0,
      is_confidential: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    return c.json({ ...item.data, id: item.id, is_confidential: true }, 201)
  }

  const result = db.run(
    `INSERT INTO priority (title, horizon, period_label, status, sort_order)
     VALUES (?, ?, ?, ?, ?)`,
    [
      body.title.trim(),
      body.horizon,
      body.period_label ?? '',
      body.status ?? 'on_track',
      body.sort_order ?? 0,
    ]
  )

  const created = db.query('SELECT * FROM priority WHERE id = ?').get(result.lastInsertRowid) as PriorityRow
  return c.json(created, 201)
})

router.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM priority WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const body = await c.req.json() as Partial<PriorityBody>
  const allowed = ['title', 'horizon', 'period_label', 'status', 'sort_order'] as const
  const fields = allowed.filter(k => k in body)
  if (fields.length === 0) return c.json({ error: 'No fields to update' }, 400)

  const sets = fields.map(f => `${f} = ?`).join(', ')
  const values: Binding[] = fields.map(f => {
    const v = (body as Record<string, Binding | undefined>)[f]
    return v ?? null
  })
  values.push(id)

  db.run(`UPDATE priority SET ${sets}, updated_at = datetime('now') WHERE id = ?`, values)
  const updated = db.query('SELECT * FROM priority WHERE id = ?').get(id) as PriorityRow
  return c.json(updated)
})

router.put('/:id/verify-boss', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM priority WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const body = await c.req.json() as { note?: string }
  db.run(
    `UPDATE priority SET boss_verified = 1, boss_verified_at = datetime('now'), boss_verified_note = ?, updated_at = datetime('now') WHERE id = ?`,
    [body.note ?? null, id]
  )
  const updated = db.query('SELECT * FROM priority WHERE id = ?').get(id) as PriorityRow
  return c.json(updated)
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM priority WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  db.run('DELETE FROM priority WHERE id = ?', [id])
  return c.json({ ok: true })
})

export { router as prioritiesRouter }
