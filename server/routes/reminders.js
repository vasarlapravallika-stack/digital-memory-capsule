import crypto from 'node:crypto'
import express from 'express'
import { readStore, writeStore } from '../data/store.js'
import { requireAuth } from './auth.js'

const router = express.Router()

router.use(requireAuth)

// GET /api/reminders
router.get('/', async (req, res, next) => {
  try {
    const store = await readStore()
    const reminders = store.reminders
      .filter((r) => r.userId === req.user.id)
      .sort((a, b) => new Date(a.reminderDate) - new Date(b.reminderDate))

    return res.json({ reminders })
  } catch (err) {
    return next(err)
  }
})

// POST /api/reminders
router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {}
    const title = String(body.title || '').trim()
    const reminderDate = String(body.reminderDate || '').trim()

    if (!title) {
      return res.status(400).json({ error: 'Reminder title is required.' })
    }
    if (!reminderDate || Number.isNaN(new Date(reminderDate).getTime())) {
      return res.status(400).json({ error: 'A valid reminder date and time is required.' })
    }

    const now = new Date().toISOString()
    const reminder = {
      id: body.id || `rem_${crypto.randomUUID()}`,
      userId: req.user.id,
      memoryId: body.memoryId || '',
      title,
      note: String(body.note || '').trim(),
      reminderDate,
      unlockDate: body.unlockDate || '',
      dismissed: Boolean(body.dismissed),
      createdAt: body.createdAt || now,
      updatedAt: now,
    }

    const store = await readStore()
    const existingIndex = store.reminders.findIndex(
      (r) =>
        r.userId === req.user.id &&
        ((body.memoryId && r.memoryId === body.memoryId) || r.id === reminder.id),
    )

    if (existingIndex !== -1) {
      store.reminders[existingIndex] = {
        ...store.reminders[existingIndex],
        ...reminder,
        id: store.reminders[existingIndex].id,
        updatedAt: now,
      }
      await writeStore(store)
      return res.json({ reminder: store.reminders[existingIndex] })
    }

    store.reminders.push(reminder)
    await writeStore(store)
    return res.status(201).json({ reminder })
  } catch (err) {
    return next(err)
  }
})

// PUT /api/reminders/:id
router.put('/:id', async (req, res, next) => {
  try {
    const store = await readStore()
    const index = store.reminders.findIndex(
      (r) => r.id === req.params.id && r.userId === req.user.id,
    )
    if (index === -1) {
      return res.status(404).json({ error: 'Reminder not found.' })
    }

    const existing = store.reminders[index]
    const body = req.body || {}
    const updated = {
      ...existing,
      title: body.title !== undefined ? String(body.title).trim() : existing.title,
      note: body.note !== undefined ? String(body.note).trim() : existing.note,
      reminderDate: body.reminderDate !== undefined ? body.reminderDate : existing.reminderDate,
      unlockDate: body.unlockDate !== undefined ? body.unlockDate : existing.unlockDate,
      dismissed: body.dismissed !== undefined ? Boolean(body.dismissed) : existing.dismissed,
      updatedAt: new Date().toISOString(),
    }

    store.reminders[index] = updated
    await writeStore(store)
    return res.json({ reminder: updated })
  } catch (err) {
    return next(err)
  }
})

// PATCH /api/reminders/:id/dismiss
router.patch('/:id/dismiss', async (req, res, next) => {
  try {
    const store = await readStore()
    const index = store.reminders.findIndex(
      (r) => r.id === req.params.id && r.userId === req.user.id,
    )
    if (index === -1) {
      return res.status(404).json({ error: 'Reminder not found.' })
    }

    store.reminders[index] = {
      ...store.reminders[index],
      dismissed: true,
      updatedAt: new Date().toISOString(),
    }
    await writeStore(store)
    return res.json({ reminder: store.reminders[index] })
  } catch (err) {
    return next(err)
  }
})

// DELETE /api/reminders/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const store = await readStore()
    const nextReminders = store.reminders.filter(
      (r) => !(r.id === req.params.id && r.userId === req.user.id),
    )
    if (nextReminders.length === store.reminders.length) {
      return res.status(404).json({ error: 'Reminder not found.' })
    }

    store.reminders = nextReminders
    await writeStore(store)
    return res.json({ deletedId: req.params.id })
  } catch (err) {
    return next(err)
  }
})

export default router
