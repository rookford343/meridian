import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type BookRow = {
  id: number
  title: string
  author: string
  status: 'want' | 'reading' | 'done'
  started_at: string | null
  finished_at: string | null
  rating: number | null
  my_notes: string | null
  linked_goal_ids: string
  ai_recommended: number
  recommendation_reason: string | null
  sort_order: number
  created_at: string
}

type BookResponse = Omit<BookRow, 'linked_goal_ids'> & { linked_goal_ids: number[] }

type BookBody = {
  title: string
  author: string
  status?: BookRow['status']
  started_at?: string | null
  finished_at?: string | null
  rating?: number | null
  my_notes?: string | null
  linked_goal_ids?: number[]
  sort_order?: number
}

type Binding = string | number | boolean | null

const SCALAR_FIELDS = ['title', 'author', 'status', 'started_at', 'finished_at', 'rating', 'my_notes', 'sort_order'] as const

function toResponse(row: BookRow): BookResponse {
  return {
    ...row,
    linked_goal_ids: JSON.parse(row.linked_goal_ids) as number[],
  }
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const rows = db.query('SELECT * FROM book ORDER BY sort_order, created_at DESC').all() as BookRow[]
  return c.json(rows.map(toResponse))
})

router.post('/', async (c) => {
  const body = await c.req.json() as BookBody
  if (!body.title?.trim()) return c.json({ error: 'title is required' }, 400)
  if (!body.author?.trim()) return c.json({ error: 'author is required' }, 400)

  const result = db.run(
    `INSERT INTO book (title, author, status, started_at, finished_at, rating, my_notes, linked_goal_ids, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      body.title.trim(),
      body.author.trim(),
      body.status ?? 'want',
      body.started_at ?? null,
      body.finished_at ?? null,
      body.rating ?? null,
      body.my_notes ?? null,
      JSON.stringify(body.linked_goal_ids ?? []),
      body.sort_order ?? 0,
    ]
  )

  const created = db.query('SELECT * FROM book WHERE id = ?').get(result.lastInsertRowid) as BookRow
  return c.json(toResponse(created), 201)
})

router.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM book WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const body = await c.req.json() as Partial<BookBody>
  const fields = SCALAR_FIELDS.filter(k => k in body)
  const sets: string[] = fields.map(f => `${f} = ?`)
  const values: Binding[] = fields.map(f => {
    const v = (body as Record<string, Binding | undefined>)[f]
    return v ?? null
  })

  if ('linked_goal_ids' in body) {
    sets.push('linked_goal_ids = ?')
    values.push(JSON.stringify(body.linked_goal_ids ?? []))
  }

  if (sets.length === 0) return c.json({ error: 'No fields to update' }, 400)
  values.push(id)

  db.run(`UPDATE book SET ${sets.join(', ')} WHERE id = ?`, values)
  const updated = db.query('SELECT * FROM book WHERE id = ?').get(id) as BookRow
  return c.json(toResponse(updated))
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM book WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  db.run('DELETE FROM book WHERE id = ?', [id])
  return c.json({ ok: true })
})

export { router as booksRouter }
