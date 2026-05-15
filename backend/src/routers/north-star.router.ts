import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type NorthStarRow = {
  id: number
  mission_sentence: string
  top_priorities: string
  non_negotiables_summary: string
  theme_word: string | null
  updated_at: string
}

type NorthStarResponse = Omit<NorthStarRow, 'top_priorities'> & { top_priorities: string[] }

type NorthStarUpdateBody = {
  mission_sentence?: string
  top_priorities?: string[]
  non_negotiables_summary?: string
  theme_word?: string | null
}

type Binding = string | number | boolean | null

const SCALAR_FIELDS = ['mission_sentence', 'non_negotiables_summary', 'theme_word'] as const

function toResponse(row: NorthStarRow): NorthStarResponse {
  return {
    ...row,
    top_priorities: JSON.parse(row.top_priorities) as string[],
  }
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const row = db.query('SELECT * FROM north_star WHERE id = 1').get() as NorthStarRow | null
  if (!row) return c.json({ error: 'North Star not found' }, 404)
  return c.json(toResponse(row))
})

router.put('/', async (c) => {
  const body = await c.req.json() as NorthStarUpdateBody
  const scalarFields = SCALAR_FIELDS.filter(k => k in body)
  const hasPriorities = 'top_priorities' in body

  if (scalarFields.length === 0 && !hasPriorities) {
    return c.json({ error: 'No fields to update' }, 400)
  }

  const sets: string[] = scalarFields.map(f => `${f} = ?`)
  const values: Binding[] = scalarFields.map(f => {
    const v = (body as Record<string, Binding | undefined>)[f]
    return v ?? null
  })

  if (hasPriorities) {
    sets.push('top_priorities = ?')
    values.push(JSON.stringify(body.top_priorities ?? []))
  }

  db.run(
    `UPDATE north_star SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = 1`,
    values
  )

  const updated = db.query('SELECT * FROM north_star WHERE id = 1').get() as NorthStarRow
  return c.json(toResponse(updated))
})

export { router as northStarRouter }
