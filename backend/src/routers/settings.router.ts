import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'
import { encryptString } from '../auth.js'
import Anthropic from '@anthropic-ai/sdk'

type AppUserRow = { claude_api_key_encrypted: string | null }

const router = new Hono()
router.use('*', authMiddleware)

router.get('/api-key', (c) => {
  const user = db.query('SELECT claude_api_key_encrypted FROM app_user WHERE id = 1').get() as AppUserRow | null
  return c.json({ configured: !!user?.claude_api_key_encrypted })
})

router.put('/api-key', async (c) => {
  const body = await c.req.json() as { api_key?: string }
  const apiKey = body.api_key?.trim()

  if (!apiKey) {
    db.run('UPDATE app_user SET claude_api_key_encrypted = NULL WHERE id = 1')
    return c.json({ configured: false })
  }

  // Validate the key with a cheap API call
  try {
    const client = new Anthropic({ apiKey })
    await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 5,
      messages: [{ role: 'user', content: 'ping' }],
    })
  } catch {
    return c.json({ error: 'Invalid API key — could not authenticate with Anthropic' }, 400)
  }

  const encrypted = await encryptString(apiKey)
  db.run('UPDATE app_user SET claude_api_key_encrypted = ? WHERE id = 1', [encrypted])
  return c.json({ configured: true })
})

router.delete('/api-key', (c) => {
  db.run('UPDATE app_user SET claude_api_key_encrypted = NULL WHERE id = 1')
  return c.json({ configured: false })
})

export { router as settingsRouter }
