import crypto from 'node:crypto'
import express from 'express'
import { readStore, writeStore } from '../data/store.js'

const router = express.Router()

function isLocked(memory) {
  if (!memory.deliveryDate) return false
  const target = new Date(memory.deliveryDate).getTime()
  return !Number.isNaN(target) && target > Date.now()
}

// GET /api/memories?userId=...&q=...
router.get('/', async (req, res, next) => {
  try {
    const { userId, q } = req.query
    const store = await readStore()

    let results = store.memories
    if (userId) {
      results = results.filter((m) => m.userId === String(userId))
    }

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
      .map((m) => ({ ...m, isLocked: isLocked(m) }))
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
    const memory = store.memories.find((m) => m.id === req.params.id)
    if (!memory) {
      return res.status(404).json({ error: 'Memory not found.' })
    }
    return res.json({ memory: { ...memory, isLocked: isLocked(memory) } })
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

    const now = new Date().toISOString()
    const memory = {
      id: body.id || `mem_${crypto.randomUUID()}`,
      userId: body.userId || 'anonymous',
      title: String(body.title).trim(),
      description: String(body.description).trim(),
      date: body.date || now.slice(0, 10),
      category: body.category || 'Milestone',
      deliveryDate: body.deliveryDate || '',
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

    return res.status(201).json({ memory: { ...memory, isLocked: isLocked(memory) } })
  } catch (err) {
    return next(err)
  }
})

// PUT /api/memories/:id
router.put('/:id', async (req, res, next) => {
  try {
    const store = await readStore()
    const index = store.memories.findIndex((m) => m.id === req.params.id)
    if (index === -1) {
      return res.status(404).json({ error: 'Memory not found.' })
    }

    const existing = store.memories[index]
    const body = req.body || {}
    const updated = {
      ...existing,
      title: body.title !== undefined ? String(body.title).trim() : existing.title,
      description:
        body.description !== undefined ? String(body.description).trim() : existing.description,
      date: body.date !== undefined ? body.date : existing.date,
      category: body.category !== undefined ? body.category : existing.category,
      deliveryDate: body.deliveryDate !== undefined ? body.deliveryDate : existing.deliveryDate,
      photoUrl: body.photoUrl !== undefined ? body.photoUrl : existing.photoUrl,
      photoName: body.photoName !== undefined ? body.photoName : existing.photoName,
      videoUrl: body.videoUrl !== undefined ? body.videoUrl : existing.videoUrl,
      videoName: body.videoName !== undefined ? body.videoName : existing.videoName,
      updatedAt: new Date().toISOString(),
    }

    store.memories[index] = updated
    await writeStore(store)

    return res.json({ memory: { ...updated, isLocked: isLocked(updated) } })
  } catch (err) {
    return next(err)
  }
})

// DELETE /api/memories/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const store = await readStore()
    const nextMemories = store.memories.filter((m) => m.id !== req.params.id)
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
