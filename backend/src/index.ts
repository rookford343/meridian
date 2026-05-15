import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { config } from './config.js'
import './db.js'
import { authRouter } from './routers/auth.router.js'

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

Bun.serve({
  port: config.port,
  fetch: app.fetch,
})

console.log(`Meridian backend running on http://localhost:${config.port}`)
