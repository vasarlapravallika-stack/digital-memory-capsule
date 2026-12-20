import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { isFirebaseAdminConfigured } from './config/firebaseAdmin.js'
import authRouter from './routes/auth.js'
import memoriesRouter from './routes/memories.js'

const app = express()
const PORT = Number(process.env.PORT) || 5000
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

app.use(
  cors({
    origin: CLIENT_ORIGIN,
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

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err)
  res.status(500).json({ error: 'Internal server error.' })
})

app.listen(PORT, () => {
  console.log(`Digital Memory Capsule API running on http://localhost:${PORT}`)
})
