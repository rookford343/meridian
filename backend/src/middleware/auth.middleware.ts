import type { Context, Next } from 'hono'
import { verifyToken } from '../auth.js'

export async function authMiddleware(c: Context, next: Next): Promise<Response | void> {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  const token = authHeader.slice(7)
  try {
    const payload = await verifyToken(token)
    c.set('userId', payload.sub)
    c.set('token', token)
    await next()
  } catch {
    return c.json({ error: 'Unauthorized' }, 401)
  }
}
