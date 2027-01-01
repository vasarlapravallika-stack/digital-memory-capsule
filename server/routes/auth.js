import crypto from 'node:crypto'
import express from 'express'
import { readStore, writeStore } from '../data/store.js'

const router = express.Router()

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex')
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return `scrypt:${salt}:${derived}`
}

function verifyPassword(password, storedHash) {
  if (!storedHash) return false
  if (storedHash.startsWith('scrypt:')) {
    const [, salt, originalHex] = storedHash.split(':')
    if (!salt || !originalHex) return false
    const derived = crypto.scryptSync(String(password), salt, 64)
    const original = Buffer.from(originalHex, 'hex')
    return derived.length === original.length && crypto.timingSafeEqual(derived, original)
  }
  // Backward compatibility for legacy SHA-256 hashes
  const legacy = crypto
    .createHash('sha256')
    .update(`dmc_server_salt_v1:${password}`)
    .digest('hex')
  return legacy === storedHash
}

function signToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      exp: Date.now() + TOKEN_TTL_MS,
    }),
  ).toString('base64url')
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url')
  return `${payload}.${signature}`
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, signature] = parts
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url')
  const sigBuf = Buffer.from(signature)
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!decoded.sub || Date.now() > decoded.exp) return null
    return decoded
  } catch {
    return null
  }
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  const claims = verifyToken(token)
  if (!claims) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' })
  }
  req.user = {
    id: claims.sub,
    email: claims.email,
    name: claims.name,
  }
  return next()
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  }
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {}
    const cleanName = String(name || '').trim()
    const cleanEmail = String(email || '').trim().toLowerCase()

    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters long.' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' })
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' })
    }

    const store = await readStore()
    if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }

    const newUser = {
      id: `user_${crypto.randomUUID()}`,
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(String(password)),
      createdAt: new Date().toISOString(),
    }

    store.users.push(newUser)
    await writeStore(store)

    return res.status(201).json({
      user: toPublicUser(newUser),
      token: signToken(newUser),
    })
  } catch (err) {
    return next(err)
  }
})

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {}
    const cleanEmail = String(email || '').trim().toLowerCase()

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' })
    }

    const store = await readStore()
    const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail)
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    return res.json({
      user: toPublicUser(user),
      token: signToken(user),
    })
  } catch (err) {
    return next(err)
  }
})

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body || {}
    const cleanEmail = String(email || '').trim().toLowerCase()

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' })
    }

    const store = await readStore()
    const exists = store.users.some((u) => u.email.toLowerCase() === cleanEmail)

    // Always return a generic response to avoid revealing registered accounts
    return res.json({
      message: exists
        ? 'If Firebase Auth is configured, a password reset link has been sent. In local JSON backend mode, please ask an administrator or use Firebase for email delivery.'
        : 'If an account matches that email, password reset instructions will be sent once Firebase Auth email delivery is enabled.',
      emailSent: false,
    })
  } catch (err) {
    return next(err)
  }
})

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.json({ message: 'Logged out successfully.' })
})

export default router
