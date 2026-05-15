import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type ProfileRow = {
  id: number
  display_name: string
  title: string
  organization: string
  role_summary: string
  boss_name: string | null
  boss_title: string | null
  team_size: number | null
  created_at: string
  updated_at: string
}

type ProfileUpdateBody = {
  display_name?: string
  title?: string
  organization?: string
  role_summary?: string
  boss_name?: string | null
  boss_title?: string | null
  team_size?: number | null
}

type Binding = string | number | boolean | null

const ALLOWED = ['display_name', 'title', 'organization', 'role_summary', 'boss_name', 'boss_title', 'team_size'] as const

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const profile = db.query('SELECT * FROM profile WHERE id = 1').get() as ProfileRow | null
  if (!profile) return c.json({ error: 'Profile not found' }, 404)
  return c.json(profile)
})

router.put('/', async (c) => {
  const body = await c.req.json() as ProfileUpdateBody
  const fields = ALLOWED.filter(k => k in body)
  if (fields.length === 0) return c.json({ error: 'No fields to update' }, 400)

  const sets = fields.map(f => `${f} = ?`).join(', ')
  const values: Binding[] = fields.map(f => {
    const v = (body as Record<string, Binding | undefined>)[f]
    return v ?? null
  })

  db.run(`UPDATE profile SET ${sets}, updated_at = datetime('now') WHERE id = 1`, values)
  const updated = db.query('SELECT * FROM profile WHERE id = 1').get() as ProfileRow
  return c.json(updated)
})

export { router as profileRouter }
