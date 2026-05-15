import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type DelegationRow = {
  id: number
  title: string
  delegated_to: string
  context: string | null
  expected_by: string | null
  status: 'active' | 'checking_in' | 'complete' | 'returned'
  check_in_frequency: string | null
  last_checked_in: string | null
  outcome_notes: string | null
  linked_goal_id: number | null
  created_at: string
  updated_at: string
}

type Binding = string | number | boolean | null

const SCALAR_FIELDS = ['title', 'delegated_to', 'context', 'expected_by', 'status', 'check_in_frequency', 'last_checked_in', 'outcome_notes', 'linked_goal_id'] as const

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const status = c.req.query('status')
  const rows = status
    ? db.query('SELECT * FROM delegation_item WHERE status = ? ORDER BY created_at DESC').all(status) as DelegationRow[]
    : db.query("SELECT * FROM delegation_item WHERE status != 'complete' AND status != 'returned' ORDER BY created_at DESC").all() as DelegationRow[]

  const all = c.req.query('all')
  if (all) {
    return c.json(db.query('SELECT * FROM delegation_item ORDER BY created_at DESC').all() as DelegationRow[])
  }
  return c.json(rows)
})

router.post('/', async (c) => {
  const body = await c.req.json() as Partial<DelegationRow>
  if (!body.title?.trim()) return c.json({ error: 'title is required' }, 400)
  if (!body.delegated_to?.trim()) return c.json({ error: 'delegated_to is required' }, 400)

  const result = db.run(
    `INSERT INTO delegation_item (title, delegated_to, context, expected_by, status, check_in_frequency, linked_goal_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      body.title.trim(),
      body.delegated_to.trim(),
      body.context ?? null,
      body.expected_by ?? null,
      body.status ?? 'active',
      body.check_in_frequency ?? null,
      body.linked_goal_id ?? null,
    ]
  )

  const created = db.query('SELECT * FROM delegation_item WHERE id = ?').get(result.lastInsertRowid) as DelegationRow
  return c.json(created, 201)
})

router.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM delegation_item WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const body = await c.req.json() as Partial<DelegationRow>
  const fields = SCALAR_FIELDS.filter(k => k in body)
  if (fields.length === 0) return c.json({ error: 'No fields to update' }, 400)

  const sets = fields.map(f => `${f} = ?`).join(', ')
  const values: Binding[] = fields.map(f => (body as Record<string, Binding | undefined>)[f] ?? null)
  values.push(id)

  db.run(`UPDATE delegation_item SET ${sets}, updated_at = datetime('now') WHERE id = ?`, values)
  const updated = db.query('SELECT * FROM delegation_item WHERE id = ?').get(id) as DelegationRow
  return c.json(updated)
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM delegation_item WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)
  db.run('DELETE FROM delegation_item WHERE id = ?', [id])
  return c.json({ ok: true })
})

export { router as delegationRouter }
