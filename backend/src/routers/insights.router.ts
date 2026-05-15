import { Hono } from 'hono'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { db } from '../db.js'

type InsightRow = {
  id: number
  book_slug: string
  book_title: string
  concept_name: string
  body: string
  prompt_question: string
  tags: string
  created_at: string
}

type InsightResponse = Omit<InsightRow, 'tags'> & { tags: string[] }

type DailyInsightRow = {
  id: number
  insight_id: number
  surfaced_on: string
  dismissed: number
  user_response: string | null
}

type TodayInsightResponse = InsightResponse & {
  daily_id: number
  surfaced_on: string
  dismissed: boolean
  user_response: string | null
}

function toInsight(row: InsightRow): InsightResponse {
  return { ...row, tags: JSON.parse(row.tags) as string[] }
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10)
}

const router = new Hono()
router.use('*', authMiddleware)

// Get all insights (optionally filtered by book_slug)
router.get('/', (c) => {
  const slug = c.req.query('book')
  const sql = slug
    ? 'SELECT * FROM insight WHERE book_slug = ? ORDER BY id'
    : 'SELECT * FROM insight ORDER BY book_slug, id'
  const rows = slug
    ? (db.query(sql).all(slug) as InsightRow[])
    : (db.query(sql).all() as InsightRow[])
  return c.json(rows.map(toInsight))
})

// Get (or create) today's daily insight
router.get('/today', (c) => {
  const today = todayDate()

  // Check if today's entry exists
  const existing = db.query(`
    SELECT di.id, di.insight_id, di.surfaced_on, di.dismissed, di.user_response,
           i.book_slug, i.book_title, i.concept_name, i.body, i.prompt_question, i.tags, i.created_at
    FROM daily_insight di
    JOIN insight i ON i.id = di.insight_id
    WHERE di.surfaced_on = ?
  `).get(today) as (DailyInsightRow & InsightRow) | null

  if (existing) {
    const response: TodayInsightResponse = {
      id: existing.insight_id,
      book_slug: existing.book_slug,
      book_title: existing.book_title,
      concept_name: existing.concept_name,
      body: existing.body,
      prompt_question: existing.prompt_question,
      tags: JSON.parse(existing.tags) as string[],
      created_at: existing.created_at,
      daily_id: existing.id,
      surfaced_on: existing.surfaced_on,
      dismissed: existing.dismissed === 1,
      user_response: existing.user_response,
    }
    return c.json(response)
  }

  // Pick an unseen insight — fallback to least-recently-seen if all seen
  const allInsights = db.query('SELECT * FROM insight').all() as InsightRow[]
  if (allInsights.length === 0) return c.json({ error: 'No insights available' }, 404)

  const seenMap = new Map(
    (db.query('SELECT insight_id, MAX(surfaced_on) as last_seen FROM daily_insight GROUP BY insight_id').all() as { insight_id: number; last_seen: string }[])
      .map(r => [r.insight_id, r.last_seen])
  )

  // Shuffle all insights, prefer unseen
  const shuffled = allInsights.sort(() => Math.random() - 0.5)
  let candidate: InsightRow | null = shuffled.find(i => !seenMap.has(i.id)) ?? null

  if (!candidate) {
    // All seen — pick the one surfaced longest ago
    candidate = shuffled.sort((a, b) => {
      const aDate = seenMap.get(a.id) ?? ''
      const bDate = seenMap.get(b.id) ?? ''
      return aDate < bDate ? -1 : 1
    })[0] ?? null
  }

  if (!candidate) return c.json({ error: 'No insights available' }, 404)

  const insertResult = db.run(
    'INSERT OR IGNORE INTO daily_insight (insight_id, surfaced_on) VALUES (?, ?)',
    [candidate.id, today]
  )

  const dailyId = insertResult.lastInsertRowid

  const response: TodayInsightResponse = {
    ...toInsight(candidate),
    daily_id: Number(dailyId),
    surfaced_on: today,
    dismissed: false,
    user_response: null,
  }
  return c.json(response)
})

// Dismiss today's insight
router.put('/today/dismiss', (c) => {
  const today = todayDate()
  db.run("UPDATE daily_insight SET dismissed = 1 WHERE surfaced_on = ?", [today])
  return c.json({ ok: true })
})

// Save a reflection response
router.put('/today/respond', async (c) => {
  const today = todayDate()
  const body = await c.req.json() as { response: string }
  if (!body.response?.trim()) return c.json({ error: 'response is required' }, 400)
  db.run("UPDATE daily_insight SET user_response = ? WHERE surfaced_on = ?", [body.response.trim(), today])
  return c.json({ ok: true })
})

export { router as insightsRouter }
