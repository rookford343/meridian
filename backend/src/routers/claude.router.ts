import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'
import { generateMissionSentence, streamMorningBrief } from '../services/claude.service.js'

type ProfileRow = Record<string, unknown>
type NorthStarRow = { top_priorities: string; [key: string]: unknown }

function loadContext(token: string) {
  const profile = db.query('SELECT * FROM profile WHERE id = 1').get() as ProfileRow | null
  const nsRaw = db.query('SELECT * FROM north_star WHERE id = 1').get() as NorthStarRow | null
  const northStar = nsRaw
    ? { ...nsRaw, top_priorities: JSON.parse(nsRaw.top_priorities as string) as string[] }
    : null
  const priorities = db.query('SELECT * FROM priority ORDER BY sort_order').all() as Record<string, unknown>[]
  const goals = db.query("SELECT * FROM goal WHERE status = 'active'").all() as Record<string, unknown>[]
  const nonNegotiables = db.query('SELECT * FROM non_negotiable WHERE is_active = 1').all() as Record<string, unknown>[]
  const books = db.query('SELECT * FROM book').all() as Record<string, unknown>[]
  return { profile: profile ?? undefined, northStar: northStar ?? undefined, priorities, goals, nonNegotiables, books, token }
}

const router = new Hono()
router.use('*', authMiddleware)

// Generate mission sentence
router.post('/generate-mission', async (c) => {
  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  const ctx = loadContext(token)

  const mission = await generateMissionSentence(ctx, token)
  if (!mission) return c.json({ error: 'Claude API key not configured' }, 402)

  return c.json({ mission_sentence: mission })
})

// Morning brief — streaming SSE
router.post('/morning-brief', async (c) => {
  const authHeader = c.req.header('Authorization') ?? ''
  const token = authHeader.slice('Bearer '.length)
  const body = await c.req.json() as { q1?: string; q2?: string; q3?: string }

  if (!body.q1 || !body.q2 || !body.q3) {
    return c.json({ error: 'q1, q2, q3 are required' }, 400)
  }

  const ctx = loadContext(token)
  const gen = streamMorningBrief(ctx, { q1: body.q1, q2: body.q2, q3: body.q3 }, token)

  c.header('Content-Type', 'text/event-stream')
  c.header('Cache-Control', 'no-cache')
  c.header('Connection', 'keep-alive')

  return c.body(
    new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of gen) {
            controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ text: chunk })}\n\n`))
          }
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'))
        } finally {
          controller.close()
        }
      },
    })
  )
})

export { router as claudeRouter }
