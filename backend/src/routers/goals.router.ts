import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'
import { addConfidentialItem, getConfidentialItemsByKind } from '../session-store.js'

type GoalRow = {
  id: number
  category: 'work' | 'personal' | 'idp'
  title: string
  description: string | null
  why: string | null
  success_looks_like: string | null
  target_date: string | null
  status: 'active' | 'paused' | 'complete' | 'dropped'
  linked_book_ids: string
  created_at: string
  updated_at: string
}

type GoalResponse = Omit<GoalRow, 'linked_book_ids'> & { linked_book_ids: number[] }

type GoalBody = {
  category: GoalRow['category']
  title: string
  description?: string | null
  why?: string | null
  success_looks_like?: string | null
  target_date?: string | null
  status?: GoalRow['status']
  linked_book_ids?: number[]
  is_confidential?: boolean
}

type Binding = string | number | boolean | null

const SCALAR_FIELDS = ['category', 'title', 'description', 'why', 'success_looks_like', 'target_date', 'status'] as const

function toResponse(row: GoalRow): GoalResponse {
  return {
    ...row,
    linked_book_ids: JSON.parse(row.linked_book_ids) as number[],
  }
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  const category = c.req.query('category')

  const sql = category
    ? 'SELECT * FROM goal WHERE category = ? ORDER BY created_at DESC'
    : 'SELECT * FROM goal ORDER BY created_at DESC'
  const rows = category
    ? (db.query(sql).all(category) as GoalRow[])
    : (db.query(sql).all() as GoalRow[])

  const confidential = getConfidentialItemsByKind(token, 'goal')
    .map(i => i.data)
    .filter(g => !category || g['category'] === category)

  return c.json([...rows.map(toResponse), ...confidential])
})

router.post('/', async (c) => {
  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  const body = await c.req.json() as GoalBody
  if (!body.title?.trim()) return c.json({ error: 'title is required' }, 400)
  if (!body.category) return c.json({ error: 'category is required' }, 400)

  if (body.is_confidential) {
    const item = addConfidentialItem(token, 'goal', {
      category: body.category,
      title: body.title.trim(),
      description: body.description ?? null,
      why: body.why ?? null,
      success_looks_like: body.success_looks_like ?? null,
      target_date: body.target_date ?? null,
      status: body.status ?? 'active',
      linked_book_ids: body.linked_book_ids ?? [],
      is_confidential: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    return c.json({ ...item.data, id: item.id, is_confidential: true }, 201)
  }

  const result = db.run(
    `INSERT INTO goal (category, title, description, why, success_looks_like, target_date, status, linked_book_ids)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      body.category,
      body.title.trim(),
      body.description ?? null,
      body.why ?? null,
      body.success_looks_like ?? null,
      body.target_date ?? null,
      body.status ?? 'active',
      JSON.stringify(body.linked_book_ids ?? []),
    ]
  )

  const created = db.query('SELECT * FROM goal WHERE id = ?').get(result.lastInsertRowid) as GoalRow
  return c.json(toResponse(created), 201)
})

router.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM goal WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const body = await c.req.json() as Partial<GoalBody>
  const fields = SCALAR_FIELDS.filter(k => k in body)
  const sets: string[] = fields.map(f => `${f} = ?`)
  const values: Binding[] = fields.map(f => {
    const v = (body as Record<string, Binding | undefined>)[f]
    return v ?? null
  })

  if ('linked_book_ids' in body) {
    sets.push('linked_book_ids = ?')
    values.push(JSON.stringify(body.linked_book_ids ?? []))
  }

  if (sets.length === 0) return c.json({ error: 'No fields to update' }, 400)
  values.push(id)

  db.run(`UPDATE goal SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = ?`, values)
  const updated = db.query('SELECT * FROM goal WHERE id = ?').get(id) as GoalRow
  return c.json(toResponse(updated))
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM goal WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  db.run('DELETE FROM goal WHERE id = ?', [id])
  return c.json({ ok: true })
})

export { router as goalsRouter }
