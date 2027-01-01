import { isFirebaseConfigured } from '../config/firebase'
import {
  generateId,
  getRemindersByUser,
  getStoredSession,
  removeReminderLocal,
  saveReminderLocal,
} from '../utils/storage'
import {
  canUseFirestoreReminders,
  firestoreDeleteReminder,
  firestoreFetchReminders,
  firestoreSaveReminder,
} from './firebaseRest'

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const TOKEN_KEY = 'dmc_auth_token'

function getAuthHeaders(extra = {}) {
  try {
    const token = localStorage.getItem(TOKEN_KEY) || ''
    return { ...extra, ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  } catch {
    return { ...extra }
  }
}

async function parseJson(res, fallback) {
  const text = await res.text()
  let data = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = {}
    }
  }
  if (!res.ok) {
    throw new Error(data.error || fallback)
  }
  return data
}

function shouldUseExpressApi(user) {
  return Boolean(API_BASE_URL && !user?.isDemo && !isFirebaseConfigured)
}

function sortReminders(list) {
  return [...list].sort(
    (a, b) => new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime(),
  )
}

export async function fetchReminders(userId, user = getStoredSession()) {
  if (canUseFirestoreReminders(user)) {
    return firestoreFetchReminders(userId)
  }

  if (shouldUseExpressApi(user)) {
    const res = await fetch(`${API_BASE_URL}/reminders`, {
      headers: getAuthHeaders(),
    })
    const data = await parseJson(res, 'Could not load reminders.')
    return sortReminders(data.reminders || [])
  }

  const local = await getRemindersByUser(userId)
  return sortReminders(local)
}

export async function saveReminder(userId, payload, user = getStoredSession()) {
  const now = new Date().toISOString()
  const reminder = {
    id: payload.id || generateId('rem'),
    userId,
    memoryId: payload.memoryId || '',
    title: String(payload.title || '').trim(),
    note: String(payload.note || '').trim(),
    reminderDate: payload.reminderDate,
    unlockDate: payload.unlockDate || '',
    dismissed: Boolean(payload.dismissed),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  }

  if (canUseFirestoreReminders(user)) {
    return firestoreSaveReminder(reminder)
  }

  if (shouldUseExpressApi(user)) {
    const res = await fetch(`${API_BASE_URL}/reminders`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(reminder),
    })
    const data = await parseJson(res, 'Could not save reminder.')
    return data.reminder
  }

  await saveReminderLocal(reminder)
  return reminder
}

export async function dismissReminderById(reminder, user = getStoredSession()) {
  const updated = {
    ...reminder,
    dismissed: true,
    updatedAt: new Date().toISOString(),
  }

  if (canUseFirestoreReminders(user)) {
    return firestoreSaveReminder(updated)
  }

  if (shouldUseExpressApi(user)) {
    const res = await fetch(
      `${API_BASE_URL}/reminders/${encodeURIComponent(reminder.id)}/dismiss`,
      {
        method: 'PATCH',
        headers: getAuthHeaders(),
      },
    )
    const data = await parseJson(res, 'Could not dismiss reminder.')
    return data.reminder
  }

  await saveReminderLocal(updated)
  return updated
}

export async function deleteReminderById(reminderId, user = getStoredSession()) {
  if (canUseFirestoreReminders(user)) {
    await firestoreDeleteReminder(reminderId)
    return
  }

  if (shouldUseExpressApi(user)) {
    const res = await fetch(`${API_BASE_URL}/reminders/${encodeURIComponent(reminderId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    await parseJson(res, 'Could not delete reminder.')
    return
  }

  await removeReminderLocal(reminderId)
}

/**
 * Syncs the reminder record associated with a saved/edited memory capsule.
 * Returns the updated reminders array so UI stays immediately in sync.
 */
export async function syncReminderForMemory(userId, memory, currentReminders, user) {
  const existing = currentReminders.find((r) => r.memoryId === memory.id)

  if (!memory.reminderDate) {
    if (existing) {
      await deleteReminderById(existing.id, user)
      return currentReminders.filter((r) => r.id !== existing.id)
    }
    return currentReminders
  }

  const saved = await saveReminder(
    userId,
    {
      id: existing?.id,
      memoryId: memory.id,
      title: memory.title,
      note: memory.reminderNote || (memory.deliveryDate ? 'Check your sealed memory capsule!' : 'Revisit this saved memory.'),
      reminderDate: memory.reminderDate,
      unlockDate: memory.deliveryDate || '',
      // Reset dismissed state when the user picks a new reminder date
      dismissed: existing && existing.reminderDate === memory.reminderDate ? existing.dismissed : false,
      createdAt: existing?.createdAt,
    },
    user,
  )

  const others = currentReminders.filter((r) => r.id !== saved.id && r.memoryId !== memory.id)
  return sortReminders([...others, saved])
}
