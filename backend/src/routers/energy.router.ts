import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type EnergyRow = {
  id: number
  label: string
  energy_type: 'deep_work' | 'admin' | 'meetings' | 'creative' | 'recovery'
  days: string
  start_time: string
  end_time: string
  is_active: number
  created_at: string
}

type Binding = string | number | boolean | null

function parseRow(row: EnergyRow) {
  return { ...row, days: JSON.parse(row.days || '[]') as string[] }
}

const router = new Hono()
router.use('*', authMiddleware)

router.get('/', (c) => {
  const rows = db.query('SELECT * FROM energy_window WHERE is_active = 1 ORDER BY start_time').all() as EnergyRow[]
  return c.json(rows.map(parseRow))
})

router.post('/', async (c) => {
  const body = await c.req.json() as {
    label?: string
    energy_type?: EnergyRow['energy_type']
    days?: string[]
    start_time?: string
    end_time?: string
  }
  if (!body.label?.trim()) return c.json({ error: 'label is required' }, 400)
  if (!body.energy_type) return c.json({ error: 'energy_type is required' }, 400)
  if (!body.start_time) return c.json({ error: 'start_time is required' }, 400)
  if (!body.end_time) return c.json({ error: 'end_time is required' }, 400)

  const result = db.run(
    'INSERT INTO energy_window (label, energy_type, days, start_time, end_time) VALUES (?, ?, ?, ?, ?)',
    [
      body.label.trim(),
      body.energy_type,
      JSON.stringify(body.days ?? []),
      body.start_time,
      body.end_time,
    ]
  )

  const created = db.query('SELECT * FROM energy_window WHERE id = ?').get(result.lastInsertRowid) as EnergyRow
  return c.json(parseRow(created), 201)
})

router.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM energy_window WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const body = await c.req.json() as {
    label?: string
    energy_type?: string
    days?: string[]
    start_time?: string
    end_time?: string
    is_active?: boolean
  }

  const sets: string[] = []
  const values: Binding[] = []

  if ('label' in body) { sets.push('label = ?'); values.push(body.label ?? null) }
  if ('energy_type' in body) { sets.push('energy_type = ?'); values.push(body.energy_type ?? null) }
  if ('days' in body) { sets.push('days = ?'); values.push(JSON.stringify(body.days ?? [])) }
  if ('start_time' in body) { sets.push('start_time = ?'); values.push(body.start_time ?? null) }
  if ('end_time' in body) { sets.push('end_time = ?'); values.push(body.end_time ?? null) }
  if ('is_active' in body) { sets.push('is_active = ?'); values.push(body.is_active ? 1 : 0) }

  if (sets.length === 0) return c.json({ error: 'No fields to update' }, 400)
  values.push(id)

  db.run(`UPDATE energy_window SET ${sets.join(', ')} WHERE id = ?`, values)
  const updated = db.query('SELECT * FROM energy_window WHERE id = ?').get(id) as EnergyRow
  return c.json(parseRow(updated))
})

router.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  const existing = db.query('SELECT id FROM energy_window WHERE id = ?').get(id)
  if (!existing) return c.json({ error: 'Not found' }, 404)
  db.run('DELETE FROM energy_window WHERE id = ?', [id])
  return c.json({ ok: true })
})

export { router as energyRouter }
