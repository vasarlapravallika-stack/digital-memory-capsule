/**
 * Persistent storage backed by IndexedDB (handles large photos & videos cleanly)
 * with localStorage fallback for auth session metadata.
 */

const DB_NAME = 'digital_memory_capsule_db'
const DB_VERSION = 2
const USERS_STORE = 'users'
const MEMORIES_STORE = 'memories'
const REMINDERS_STORE = 'reminders'
const SESSION_KEY = 'dmc_active_session'

function createCoverArt({ from, to, accent, label }) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${from}"/>
          <stop offset="100%" stop-color="${to}"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <circle cx="140" cy="110" r="130" fill="#ffffff" fill-opacity="0.34"/>
      <circle cx="670" cy="390" r="180" fill="${accent}" fill-opacity="0.22"/>
      <circle cx="590" cy="120" r="46" fill="#ffffff" fill-opacity="0.45"/>
      <path d="M90 360 Q280 260 440 340 T760 280 L760 500 L90 500 Z" fill="#ffffff" fill-opacity="0.25"/>
      <text x="400" y="255" text-anchor="middle" font-family="Georgia, serif" font-size="34" font-style="italic" fill="#4f3366" fill-opacity="0.82">${label}</text>
      <text x="400" y="294" text-anchor="middle" font-family="sans-serif" font-size="14" letter-spacing="4" fill="#6d4c86" fill-opacity="0.65">KEEPSAKE MOMENT</text>
    </svg>
  `.trim()
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function buildSampleMemories(userId) {
  const now = new Date()
  const pastOne = new Date(now)
  pastOne.setDate(now.getDate() - 18)

  const pastTwo = new Date(now)
  pastTwo.setDate(now.getDate() - 45)

  const futureDate = new Date(now)
  futureDate.setMonth(now.getMonth() + 6)
  futureDate.setHours(9, 0, 0, 0)

  return [
    {
      id: generateId('mem'),
      userId,
      title: 'Sunset Picnic at Lavender Hill',
      description:
        'Spread out a linen blanket right as the sky melted into cotton-candy pink and soft violet. We laughed until the first stars appeared, talked about where we hoped to be in five years, and promised never to rush quiet evenings like this one.',
      date: pastOne.toISOString().slice(0, 10),
      category: 'Travel',
      deliveryDate: '',
      photoUrl: createCoverArt({
        from: '#ffd8e8',
        to: '#e2d4ff',
        accent: '#c084fc',
        label: 'Lavender Hill Sunset',
      }),
      photoName: 'lavender-hill-sunset.svg',
      videoUrl: '',
      videoName: '',
      createdAt: pastOne.toISOString(),
      updatedAt: pastOne.toISOString(),
    },
    {
      id: generateId('mem'),
      userId,
      title: 'First Day of My New Chapter',
      description:
        'Nervous butterflies, a brand-new notebook, and the warmest iced latte from the corner cafe. I wrote down three promises to myself today: stay curious, celebrate small progress, and keep choosing kindness even on busy mornings.',
      date: pastTwo.toISOString().slice(0, 10),
      category: 'Milestone',
      deliveryDate: '',
      photoUrl: createCoverArt({
        from: '#f3e5ff',
        to: '#ffe4ef',
        accent: '#f472b6',
        label: 'A Brand-New Beginning',
      }),
      photoName: 'new-chapter.svg',
      videoUrl: '',
      videoName: '',
      createdAt: pastTwo.toISOString(),
      updatedAt: pastTwo.toISOString(),
    },
    {
      id: generateId('mem'),
      userId,
      title: 'Letter to Future Me — Next Season',
      description:
        'Dear future me, I hope you are proud of how gently you handled the unknowns. Remember how exciting it felt to plant these dreams? Take a deep breath, read this with a cup of tea, and notice how many little wishes quietly came true.',
      date: now.toISOString().slice(0, 10),
      category: 'Future Self',
      deliveryDate: futureDate.toISOString().slice(0, 16),
      photoUrl: '',
      photoName: '',
      videoUrl: '',
      videoName: '',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
  ]
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(USERS_STORE)) {
        const usersStore = db.createObjectStore(USERS_STORE, { keyPath: 'id' })
        usersStore.createIndex('email', 'email', { unique: true })
      }
      if (!db.objectStoreNames.contains(MEMORIES_STORE)) {
        const memoriesStore = db.createObjectStore(MEMORIES_STORE, { keyPath: 'id' })
        memoriesStore.createIndex('userId', 'userId', { unique: false })
      }
      if (!db.objectStoreNames.contains(REMINDERS_STORE)) {
        const remindersStore = db.createObjectStore(REMINDERS_STORE, { keyPath: 'id' })
        remindersStore.createIndex('userId', 'userId', { unique: false })
        remindersStore.createIndex('memoryId', 'memoryId', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Failed to open local database.'))
  })
}

async function withStore(storeName, mode, callback) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode)
    const store = tx.objectStore(storeName)
    let result
    try {
      result = callback(store)
    } catch (err) {
      db.close()
      reject(err)
      return
    }

    tx.oncomplete = () => {
      db.close()
      resolve(result?.result !== undefined ? result.result : result)
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error || new Error('Database transaction failed.'))
    }
  })
}

export async function getAllUsers() {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(USERS_STORE, 'readonly')
    const req = tx.objectStore(USERS_STORE).getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => db.close()
  })
}

export async function getUserByEmail(email) {
  const normalized = email.trim().toLowerCase()
  const users = await getAllUsers()
  return users.find((u) => u.email.toLowerCase() === normalized) || null
}

export async function saveUser(user) {
  return withStore(USERS_STORE, 'readwrite', (store) => store.put(user))
}

export async function getMemoriesByUser(userId) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEMORIES_STORE, 'readonly')
    const index = tx.objectStore(MEMORIES_STORE).index('userId')
    const req = index.getAll(userId)
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => db.close()
  })
}

export async function saveMemory(memory) {
  return withStore(MEMORIES_STORE, 'readwrite', (store) => store.put(memory))
}

export async function removeMemory(memoryId) {
  return withStore(MEMORIES_STORE, 'readwrite', (store) => store.delete(memoryId))
}

export async function getRemindersByUser(userId) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(REMINDERS_STORE, 'readonly')
    const index = tx.objectStore(REMINDERS_STORE).index('userId')
    const req = index.getAll(userId)
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => db.close()
  })
}

export async function saveReminderLocal(reminder) {
  return withStore(REMINDERS_STORE, 'readwrite', (store) => store.put(reminder))
}

export async function removeReminderLocal(reminderId) {
  return withStore(REMINDERS_STORE, 'readwrite', (store) => store.delete(reminderId))
}

export function buildSampleReminders(userId, sampleMemories = []) {
  const futureSoon = new Date()
  futureSoon.setDate(futureSoon.getDate() + 3)
  futureSoon.setHours(9, 0, 0, 0)

  const capsuleMemory = sampleMemories.find((m) => Boolean(m.deliveryDate))
  const reminders = [
    {
      id: generateId('rem'),
      userId,
      memoryId: sampleMemories[0]?.id || '',
      title: sampleMemories[0]?.title || 'Revisit Lavender Hill Sunset',
      note: 'Take a quiet break and look back at your favorite travel snapshots.',
      reminderDate: futureSoon.toISOString().slice(0, 16),
      unlockDate: '',
      dismissed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]

  if (capsuleMemory?.deliveryDate) {
    reminders.push({
      id: generateId('rem'),
      userId,
      memoryId: capsuleMemory.id,
      title: capsuleMemory.title,
      note: 'Your sealed Future Self letter is scheduled to unlock!',
      reminderDate: capsuleMemory.deliveryDate,
      unlockDate: capsuleMemory.deliveryDate,
      dismissed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
  }

  return reminders
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setStoredSession(user) {
  try {
    if (!user) {
      localStorage.removeItem(SESSION_KEY)
      return
    }
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      isDemo: Boolean(user.isDemo),
      createdAt: user.createdAt,
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser))
  } catch {
    // Ignore storage access issues
  }
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the selected file.'))
    reader.readAsDataURL(file)
  })
}

/**
 * Simple client-side password hash for local demo authentication.
 * NOTE: Real production authentication uses Firebase Auth or server-side bcrypt.
 */
export async function hashPassword(password) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`dmc_salt_v1:${password}`)
    const digest = await crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  return `plain_${btoa(unescape(encodeURIComponent(password)))}`
}
