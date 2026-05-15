import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { config } from './config.js'
import './db.js'
import { authRouter } from './routers/auth.router.js'
import { profileRouter } from './routers/profile.router.js'
import { northStarRouter } from './routers/north-star.router.js'
import { nonNegotiablesRouter } from './routers/non-negotiables.router.js'
import { prioritiesRouter } from './routers/priorities.router.js'
import { goalsRouter } from './routers/goals.router.js'
import { booksRouter } from './routers/books.router.js'
import { insightsRouter } from './routers/insights.router.js'
import { settingsRouter } from './routers/settings.router.js'
import { claudeRouter } from './routers/claude.router.js'
import { checkinRouter } from './routers/checkin.router.js'
import { distractionsRouter } from './routers/distractions.router.js'
import { teamRouter, teamPublicRouter } from './routers/team.router.js'
import { delegationRouter } from './routers/delegation.router.js'
import { energyRouter } from './routers/energy.router.js'
import { reviewRouter } from './routers/review.router.js'

const app = new Hono()

app.use(
  '*',
  cors({
    origin: 'http://localhost:5174',
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
)

app.get('/health', (c) => c.json({ status: 'ok', version: '0.1.0' }))

app.route('/auth', authRouter)
app.route('/profile', profileRouter)
app.route('/north-star', northStarRouter)
app.route('/non-negotiables', nonNegotiablesRouter)
app.route('/priorities', prioritiesRouter)
app.route('/goals', goalsRouter)
app.route('/books', booksRouter)
app.route('/insights', insightsRouter)
app.route('/settings', settingsRouter)
app.route('/claude', claudeRouter)
app.route('/checkin', checkinRouter)
app.route('/distractions', distractionsRouter)
app.route('/team', teamRouter)
app.route('/shared', teamPublicRouter)
app.route('/delegation', delegationRouter)
app.route('/energy-windows', energyRouter)
app.route('/review-periods', reviewRouter)

Bun.serve({
  port: config.port,
  fetch: app.fetch,
})

console.log(`Meridian backend running on http://localhost:${config.port}`)
