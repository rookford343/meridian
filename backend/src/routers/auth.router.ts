import { Hono } from 'hono'
import { db } from '../db.js'
import { hashPassphrase, verifyPassphrase, signToken } from '../auth.js'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { clearSession } from '../session-store.js'

const router = new Hono()

router.post('/setup', async (c) => {
  const existing = db.query('SELECT id FROM app_user LIMIT 1').get()
  if (existing) return c.json({ error: 'Already configured' }, 409)

  const body = await c.req.json<{ passphrase?: string }>()
  if (!body.passphrase || body.passphrase.length < 8) {
    return c.json({ error: 'Passphrase must be at least 8 characters' }, 400)
  }

  const hash = await hashPassphrase(body.passphrase)
  db.run('INSERT INTO app_user (passphrase_hash) VALUES (?)', [hash])
  // Seed empty profile and north_star rows
  db.run('INSERT INTO profile (id) VALUES (1)')
  db.run('INSERT INTO north_star (id) VALUES (1)')

  const token = await signToken(1)
  return c.json({ token, setup: true }, 201)
})

router.post('/login', async (c) => {
  const user = db.query('SELECT id, passphrase_hash FROM app_user WHERE id = 1').get() as
    | { id: number; passphrase_hash: string }
    | null
  if (!user) return c.json({ error: 'Not configured' }, 404)

  const body = await c.req.json<{ passphrase?: string }>()
  if (!body.passphrase) return c.json({ error: 'Passphrase required' }, 400)

  const valid = await verifyPassphrase(body.passphrase, user.passphrase_hash)
  if (!valid) return c.json({ error: 'Invalid passphrase' }, 401)

  db.run("UPDATE app_user SET last_login_at = datetime('now') WHERE id = 1")
  const token = await signToken(1)
  return c.json({ token })
})

router.get('/me', authMiddleware, (c) => {
  return c.json({ id: 1, setup_complete: true })
})

router.put('/passphrase', authMiddleware, async (c) => {
  const user = db.query('SELECT passphrase_hash FROM app_user WHERE id = 1').get() as
    | { passphrase_hash: string }
    | null
  if (!user) return c.json({ error: 'Not configured' }, 404)

  const body = await c.req.json<{ current_passphrase?: string; new_passphrase?: string }>()
  if (!body.current_passphrase || !body.new_passphrase) {
    return c.json({ error: 'Both passphrases required' }, 400)
  }
  if (body.new_passphrase.length < 8) {
    return c.json({ error: 'New passphrase must be at least 8 characters' }, 400)
  }

  const valid = await verifyPassphrase(body.current_passphrase, user.passphrase_hash)
  if (!valid) return c.json({ error: 'Current passphrase is incorrect' }, 401)

  const newHash = await hashPassphrase(body.new_passphrase)
  db.run('UPDATE app_user SET passphrase_hash = ? WHERE id = 1', [newHash])
  return c.json({ ok: true })
})

router.post('/logout', authMiddleware, (c) => {
  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  clearSession(token)
  return c.json({ ok: true })
})

export { router as authRouter }
