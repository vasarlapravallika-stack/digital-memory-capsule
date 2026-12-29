import { isFirebaseConfigured } from '../config/firebase'
import {
  buildSampleMemories,
  generateId,
  getMemoriesByUser,
  getStoredSession,
  getUserByEmail,
  hashPassword,
  removeMemory,
  saveMemory,
  saveUser,
  setStoredSession,
} from '../utils/storage'

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const DEMO_EMAIL = 'demo@memorycapsule.app'
const TOKEN_KEY = 'dmc_auth_token'

function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

function setStoredToken(token) {
  try {
    if (!token) {
      localStorage.removeItem(TOKEN_KEY)
    } else {
      localStorage.setItem(TOKEN_KEY, token)
    }
  } catch {
    // Ignore storage access errors
  }
}

function buildAuthHeaders(extra = {}) {
  const token = getStoredToken()
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function parseJsonResponse(res, fallbackMessage) {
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
    throw new Error(data.error || fallbackMessage)
  }
  return data
}

export function getActiveDataMode() {
  if (API_BASE_URL) return 'Express API'
  if (isFirebaseConfigured) return 'Firebase Ready'
  return 'Local Demo Mode'
}

export async function restoreSession() {
  const session = getStoredSession()
  if (!session) return null
  if (API_BASE_URL && !session.isDemo && !getStoredToken()) {
    setStoredSession(null)
    return null
  }
  return session
}

export async function registerUser({ name, email, password }) {
  const cleanName = name.trim()
  const cleanEmail = email.trim().toLowerCase()

  if (!cleanName || cleanName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).')
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.')
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters long.')
  }

  if (API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cleanName, email: cleanEmail, password }),
    })
    const data = await parseJsonResponse(res, 'Registration failed.')
    if (data.token) setStoredToken(data.token)
    setStoredSession(data.user)
    return data.user
  }

  const existing = await getUserByEmail(cleanEmail)
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in instead.')
  }

  const passwordHash = await hashPassword(password)
  const newUser = {
    id: generateId('user'),
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    isDemo: false,
    createdAt: new Date().toISOString(),
  }

  await saveUser(newUser)
  setStoredToken('')
  setStoredSession(newUser)
  return {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    isDemo: false,
    createdAt: newUser.createdAt,
  }
}

export async function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase()
  if (!cleanEmail || !password) {
    throw new Error('Please enter both your email and password.')
  }

  if (API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password }),
    })
    const data = await parseJsonResponse(res, 'Invalid email or password.')
    if (data.token) setStoredToken(data.token)
    setStoredSession(data.user)
    return data.user
  }

  const user = await getUserByEmail(cleanEmail)
  if (!user) {
    throw new Error('No account found with that email. Try creating an account or using Demo Login.')
  }

  const passwordHash = await hashPassword(password)
  if (user.passwordHash !== passwordHash) {
    throw new Error('Incorrect password. Please try again.')
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    isDemo: Boolean(user.isDemo),
    createdAt: user.createdAt,
  }
  setStoredToken('')
  setStoredSession(safeUser)
  return safeUser
}

export async function loginDemoUser() {
  let demoUser = await getUserByEmail(DEMO_EMAIL)
  if (!demoUser) {
    demoUser = {
      id: 'user_demo_keepsake',
      name: 'Aria Patel',
      email: DEMO_EMAIL,
      passwordHash: await hashPassword('demo1234'),
      isDemo: true,
      createdAt: new Date().toISOString(),
    }
    await saveUser(demoUser)
    const seeds = buildSampleMemories(demoUser.id)
    for (const memory of seeds) {
      await saveMemory(memory)
    }
  }

  const safeUser = {
    id: demoUser.id,
    name: demoUser.name,
    email: demoUser.email,
    isDemo: true,
    createdAt: demoUser.createdAt,
  }
  // Demo Vault always runs cleanly on local IndexedDB even if API_BASE_URL is configured
  setStoredToken('')
  setStoredSession(safeUser)
  return safeUser
}

export async function logoutUser() {
  if (API_BASE_URL && getStoredToken()) {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: buildAuthHeaders(),
      })
    } catch {
      // Clear local session even if backend is unreachable
    }
  }
  setStoredToken('')
  setStoredSession(null)
}

function shouldUseApi(user) {
  return Boolean(API_BASE_URL && !user?.isDemo)
}

export async function fetchMemories(userId, user = getStoredSession()) {
  if (shouldUseApi(user)) {
    const res = await fetch(`${API_BASE_URL}/memories`, {
      headers: buildAuthHeaders(),
    })
    const data = await parseJsonResponse(res, 'Could not load memories.')
    return data.memories || []
  }

  const items = await getMemoriesByUser(userId)
  return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export async function createMemory(userId, payload, user = getStoredSession()) {
  const now = new Date().toISOString()
  const record = {
    id: generateId('mem'),
    userId,
    title: payload.title.trim(),
    description: payload.description.trim(),
    date: payload.date,
    category: payload.category || 'Milestone',
    deliveryDate: payload.deliveryDate || '',
    photoUrl: payload.photoUrl || '',
    photoName: payload.photoName || '',
    videoUrl: payload.videoUrl || '',
    videoName: payload.videoName || '',
    createdAt: now,
    updatedAt: now,
  }

  if (shouldUseApi(user)) {
    const res = await fetch(`${API_BASE_URL}/memories`, {
      method: 'POST',
      headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(record),
    })
    const data = await parseJsonResponse(res, 'Could not save memory.')
    return data.memory
  }

  await saveMemory(record)
  return record
}

export async function updateMemory(existingMemory, payload, user = getStoredSession()) {
  const updated = {
    ...existingMemory,
    title: payload.title.trim(),
    description: payload.description.trim(),
    date: payload.date,
    category: payload.category || 'Milestone',
    deliveryDate: payload.deliveryDate || '',
    photoUrl: payload.photoUrl || '',
    photoName: payload.photoName || '',
    videoUrl: payload.videoUrl || '',
    videoName: payload.videoName || '',
    updatedAt: new Date().toISOString(),
  }

  if (shouldUseApi(user)) {
    const res = await fetch(`${API_BASE_URL}/memories/${encodeURIComponent(existingMemory.id)}`, {
      method: 'PUT',
      headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(updated),
    })
    const data = await parseJsonResponse(res, 'Could not update memory.')
    return data.memory
  }

  await saveMemory(updated)
  return updated
}

export async function deleteMemoryById(memoryId, user = getStoredSession()) {
  if (shouldUseApi(user)) {
    const res = await fetch(`${API_BASE_URL}/memories/${encodeURIComponent(memoryId)}`, {
      method: 'DELETE',
      headers: buildAuthHeaders(),
    })
    await parseJsonResponse(res, 'Could not delete memory.')
    return
  }

  await removeMemory(memoryId)
}

export async function seedStarterMemoriesForUser(userId, user = getStoredSession()) {
  const samples = buildSampleMemories(userId)
  if (shouldUseApi(user)) {
    const created = []
    for (const memory of samples) {
      created.push(await createMemory(userId, memory, user))
    }
    return created
  }
  for (const memory of samples) {
    await saveMemory(memory)
  }
  return samples
}
