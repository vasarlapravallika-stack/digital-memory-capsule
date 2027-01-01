import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { isFirebaseAdminConfigured } from './config/firebaseAdmin.js'
import authRouter from './routes/auth.js'
import memoriesRouter from './routes/memories.js'
import remindersRouter from './routes/reminders.js'

const app = express()
const PORT = Number(process.env.PORT) || 5000

const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  ...configuredOrigins,
])

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.has(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`))
    },
    credentials: true,
  }),
)
// Allow larger payloads for base64 photo/video uploads during local development
app.use(express.json({ limit: '40mb' }))

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Digital Memory Capsule API',
    mode: isFirebaseAdminConfigured ? 'firebase' : 'local-json',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/auth', authRouter)
app.use('/api/memories', memoriesRouter)
app.use('/api/reminders', remindersRouter)

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err)
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' })
})

app.listen(PORT, () => {
  console.log(`Digital Memory Capsule API running on http://localhost:${PORT}`)
})
