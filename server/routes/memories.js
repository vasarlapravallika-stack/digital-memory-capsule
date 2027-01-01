import crypto from 'node:crypto'
import express from 'express'
import { readStore, writeStore } from '../data/store.js'
import { requireAuth } from './auth.js'

const router = express.Router()

function isLocked(memory) {
  if (!memory.deliveryDate) return false
  const target = new Date(memory.deliveryDate).getTime()
  return !Number.isNaN(target) && target > Date.now()
}

function sanitizeMemory(memory) {
  const locked = isLocked(memory)
  if (!locked) {
    return { ...memory, isLocked: false }
  }
  // Redact sealed capsule contents server-side until the delivery date arrives
  return {
    id: memory.id,
    userId: memory.userId,
    title: memory.title,
    date: memory.date,
    category: memory.category,
    deliveryDate: memory.deliveryDate,
    reminderDate: memory.reminderDate || '',
    reminderNote: memory.reminderNote || '',
    hasPhoto: Boolean(memory.photoUrl),
    hasVideo: Boolean(memory.videoUrl),
    createdAt: memory.createdAt,
    updatedAt: memory.updatedAt,
    isLocked: true,
    description: '',
    photoUrl: '',
    photoName: '',
    videoUrl: '',
    videoName: '',
  }
}

router.use(requireAuth)

// GET /api/memories?q=...
router.get('/', async (req, res, next) => {
  try {
    const { q } = req.query
    const store = await readStore()

    let results = store.memories.filter((m) => m.userId === req.user.id)

    if (q) {
      const needle = String(q).trim().toLowerCase()
      results = results.filter((m) => {
        const text = [m.title, m.category, m.date, isLocked(m) ? '' : m.description]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return text.includes(needle)
      })
    }

    results = results
      .map(sanitizeMemory)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    return res.json({ memories: results })
  } catch (err) {
    return next(err)
  }
})

// GET /api/memories/:id
router.get('/:id', async (req, res, next) => {
  try {
    const store = await readStore()
    const memory = store.memories.find(
      (m) => m.id === req.params.id && m.userId === req.user.id,
    )
    if (!memory) {
      return res.status(404).json({ error: 'Memory not found.' })
    }
    return res.json({ memory: sanitizeMemory(memory) })
  } catch (err) {
    return next(err)
  }
})

// POST /api/memories
router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {}
    if (!body.title || !String(body.title).trim()) {
      return res.status(400).json({ error: 'Memory title is required.' })
    }
    if (!body.description || !String(body.description).trim()) {
      return res.status(400).json({ error: 'Memory description is required.' })
    }

    if (body.deliveryDate) {
      const target = new Date(body.deliveryDate).getTime()
      if (Number.isNaN(target)) {
        return res.status(400).json({ error: 'Invalid delivery date.' })
      }
      if (target <= Date.now()) {
        return res.status(400).json({ error: 'Delivery date must be in the future.' })
      }
    }

    const now = new Date().toISOString()
    const memory = {
      id: body.id || `mem_${crypto.randomUUID()}`,
      userId: req.user.id,
      title: String(body.title).trim(),
      description: String(body.description).trim(),
      date: body.date || now.slice(0, 10),
      category: body.category || 'Milestone',
      deliveryDate: body.deliveryDate || '',
      reminderDate: body.reminderDate || '',
      reminderNote: body.reminderNote ? String(body.reminderNote).trim() : '',
      photoUrl: body.photoUrl || '',
      photoName: body.photoName || '',
      videoUrl: body.videoUrl || '',
      videoName: body.videoName || '',
      createdAt: body.createdAt || now,
      updatedAt: now,
    }

    const store = await readStore()
    store.memories.unshift(memory)
    await writeStore(store)

    return res.status(201).json({ memory: sanitizeMemory(memory) })
  } catch (err) {
    return next(err)
  }
})

// PUT /api/memories/:id
router.put('/:id', async (req, res, next) => {
  try {
    const store = await readStore()
    const index = store.memories.findIndex(
      (m) => m.id === req.params.id && m.userId === req.user.id,
    )
    if (index === -1) {
      return res.status(404).json({ error: 'Memory not found.' })
    }

    const existing = store.memories[index]
    const body = req.body || {}
    const locked = isLocked(existing)

    const updated = {
      ...existing,
      title: body.title !== undefined ? String(body.title).trim() : existing.title,
      description:
        locked && (!body.description || !String(body.description).trim())
          ? existing.description
          : body.description !== undefined
            ? String(body.description).trim()
            : existing.description,
      date: body.date !== undefined ? body.date : existing.date,
      category: body.category !== undefined ? body.category : existing.category,
      deliveryDate: body.deliveryDate !== undefined ? body.deliveryDate : existing.deliveryDate,
      reminderDate: body.reminderDate !== undefined ? body.reminderDate : existing.reminderDate || '',
      reminderNote:
        body.reminderNote !== undefined
          ? String(body.reminderNote).trim()
          : existing.reminderNote || '',
      photoUrl: locked && !body.photoUrl ? existing.photoUrl : body.photoUrl !== undefined ? body.photoUrl : existing.photoUrl,
      photoName: locked && !body.photoName ? existing.photoName : body.photoName !== undefined ? body.photoName : existing.photoName,
      videoUrl: locked && !body.videoUrl ? existing.videoUrl : body.videoUrl !== undefined ? body.videoUrl : existing.videoUrl,
      videoName: locked && !body.videoName ? existing.videoName : body.videoName !== undefined ? body.videoName : existing.videoName,
      updatedAt: new Date().toISOString(),
    }

    store.memories[index] = updated
    await writeStore(store)

    return res.json({ memory: sanitizeMemory(updated) })
  } catch (err) {
    return next(err)
  }
})

// DELETE /api/memories/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const store = await readStore()
    const nextMemories = store.memories.filter(
      (m) => !(m.id === req.params.id && m.userId === req.user.id),
    )
    if (nextMemories.length === store.memories.length) {
      return res.status(404).json({ error: 'Memory not found.' })
    }

    store.memories = nextMemories
    await writeStore(store)

    return res.json({ deletedId: req.params.id })
  } catch (err) {
    return next(err)
  }
})

export default router
