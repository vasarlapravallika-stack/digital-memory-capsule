import crypto from 'node:crypto'
import express from 'express'
import { readStore, writeStore } from '../data/store.js'

const router = express.Router()

function hashPassword(password) {
  return crypto
    .createHash('sha256')
    .update(`dmc_server_salt_v1:${password}`)
    .digest('hex')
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

    return res.status(201).json({ user: toPublicUser(newUser) })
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
    if (!user || user.passwordHash !== hashPassword(String(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    return res.json({ user: toPublicUser(user) })
  } catch (err) {
    return next(err)
  }
})

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.json({ message: 'Logged out successfully.' })
})

export default router
