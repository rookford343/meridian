import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type NonNegotiableRow = {
  id: number
  title: string
  category: 'family' | 'health' | 'learning' | 'faith' | 'recovery' | 'other'
  time_block: string | null
  recurrence: 'daily' | 'weekdays' | 'weekends' | 'weekly' | 'custom'
  custom_days: string
  min_duration_minutes: number | null
  notes: string | null
  is_active: number
  created_at: string
}

type NonNegotiableResponse = Omit<NonNegotiableRow, 'custom_days'> & { custom_days: string[] }

type NonNegotiableBody = {
  title: string
  category: NonNegotiableRow['category']
  time_block?: string | null
  recurrence?: NonNegotiableRow['recurrence']
  custom_days?: string[]
  min_duration_minutes?: number | null
  notes?: string | null
}

type Binding = string | number | boolean | null

const SCALAR_FIELDS = ['title', 'category', 'time_block', 'recurrence', 'min_duration_minutes', 'notes'] as const

function toResponse(row: NonNegotiableRow): NonNegotiableResponse {
  return {
    ...row,
    custom_days: JSON.parse(row.custom_days || '[]') as string[],
  }
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const rows = db.query('SELECT * FROM non_negotiable WHERE is_active = 1 ORDER BY id').all() as NonNegotiableRow[]
  return c.json(rows.map(toResponse))
})

router.post('/', async (c) => {
  const body = await c.req.json() as NonNegotiableBody
  if (!body.title?.trim()) return c.json({ error: 'title is required' }, 400)
  if (!body.category) return c.json({ error: 'category is required' }, 400)

  const result = db.run(
    `INSERT INTO non_negotiable (title, category, time_block, recurrence, custom_days, min_duration_minutes, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      body.title.trim(),
      body.category,
      body.time_block ?? null,
      body.recurrence ?? 'daily',
      JSON.stringify(body.custom_days ?? []),
      body.min_duration_minutes ?? null,
      body.notes ?? null,
    ]
  )

  const created = db.query('SELECT * FROM non_negotiable WHERE id = ?').get(result.lastInsertRowid) as NonNegotiableRow
  return c.json(toResponse(created), 201)
})

router.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM non_negotiable WHERE id = ? AND is_active = 1').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const body = await c.req.json() as Partial<NonNegotiableBody>
  const fields = SCALAR_FIELDS.filter(k => k in body)
  const sets: string[] = fields.map(f => `${f} = ?`)
  const values: Binding[] = fields.map(f => {
    const v = (body as Record<string, Binding | undefined>)[f]
    return v ?? null
  })

  if ('custom_days' in body) {
    sets.push('custom_days = ?')
    values.push(JSON.stringify(body.custom_days ?? []))
  }

  if (sets.length === 0) return c.json({ error: 'No fields to update' }, 400)
  values.push(id)

  db.run(`UPDATE non_negotiable SET ${sets.join(', ')} WHERE id = ?`, values)
  const updated = db.query('SELECT * FROM non_negotiable WHERE id = ?').get(id) as NonNegotiableRow
  return c.json(toResponse(updated))
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM non_negotiable WHERE id = ? AND is_active = 1').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  db.run('UPDATE non_negotiable SET is_active = 0 WHERE id = ?', [id])
  return c.json({ ok: true })
})

export { router as nonNegotiablesRouter }
