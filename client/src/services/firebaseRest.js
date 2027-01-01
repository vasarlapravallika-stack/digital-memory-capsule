/**
 * Zero-dependency Firebase Auth & Cloud Firestore REST API helper.
 *
 * Activates automatically whenever `VITE_FIREBASE_API_KEY` and
 * `VITE_FIREBASE_PROJECT_ID` are provided in `client/.env`.
 *
 * Supported features without needing extra npm packages:
 * - Email/Password Registration (`accounts:signUp`)
 * - Email/Password Sign In (`accounts:signInWithPassword`)
 * - Password Reset Email (`accounts:sendOobCode`)
 * - Reminders collection CRUD in Cloud Firestore (`reminders`)
 *
 * Note: For large photo/video file uploads to Firebase Storage, install the
 * official `firebase` SDK and uncomment `client/src/config/firebase.js`.
 */

import { firebaseConfig, isFirebaseConfigured } from '../config/firebase'

const AUTH_BASE = 'https://identitytoolkit.googleapis.com/v1'
const FIREBASE_TOKEN_KEY = 'dmc_firebase_id_token'

function getFirestoreBase() {
  return `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`
}

export function getFirebaseIdToken() {
  try {
    return localStorage.getItem(FIREBASE_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setFirebaseIdToken(token) {
  try {
    if (!token) {
      localStorage.removeItem(FIREBASE_TOKEN_KEY)
    } else {
      localStorage.setItem(FIREBASE_TOKEN_KEY, token)
    }
  } catch {
    // Ignore storage access errors
  }
}

function mapFirebaseAuthError(code) {
  const table = {
    EMAIL_EXISTS: 'An account with this email already exists. Please sign in instead.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    WEAK_PASSWORD: 'Password must be at least 6 characters long.',
    EMAIL_NOT_FOUND: 'No account found with that email address.',
    INVALID_PASSWORD: 'Incorrect password. Please try again.',
    INVALID_LOGIN_CREDENTIALS: 'Invalid email or password. Please check your credentials.',
    USER_DISABLED: 'This account has been disabled.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Please wait a moment and try again.',
  }
  const cleanKey = String(code || '').split(' ')[0]
  return table[cleanKey] || code || 'Firebase authentication failed.'
}

async function firebaseAuthRequest(endpoint, body) {
  const url = `${AUTH_BASE}/${endpoint}?key=${encodeURIComponent(firebaseConfig.apiKey)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(mapFirebaseAuthError(data?.error?.message))
  }
  return data
}

export async function firebaseSignUp({ name, email, password }) {
  const data = await firebaseAuthRequest('accounts:signUp', {
    email,
    password,
    returnSecureToken: true,
  })

  if (name && data.idToken) {
    await firebaseAuthRequest('accounts:update', {
      idToken: data.idToken,
      displayName: name,
      returnSecureToken: false,
    }).catch(() => {})
  }

  setFirebaseIdToken(data.idToken)
  return {
    id: data.localId,
    name: name || email.split('@')[0],
    email: data.email || email,
    isDemo: false,
    provider: 'firebase',
    createdAt: new Date().toISOString(),
  }
}

export async function firebaseSignIn({ email, password }) {
  const data = await firebaseAuthRequest('accounts:signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  })

  setFirebaseIdToken(data.idToken)
  return {
    id: data.localId,
    name: data.displayName || email.split('@')[0],
    email: data.email || email,
    isDemo: false,
    provider: 'firebase',
    createdAt: new Date().toISOString(),
  }
}

export async function firebaseSendPasswordReset(email) {
  await firebaseAuthRequest('accounts:sendOobCode', {
    requestType: 'PASSWORD_RESET',
    email,
  })
  return {
    message: `A password reset link has been sent to ${email}. Please check your inbox and spam folder.`,
    emailSent: true,
  }
}

export function firebaseSignOut() {
  setFirebaseIdToken('')
}

// ---------- Cloud Firestore REST Helpers (Reminders Collection) ----------

function toFirestoreValue(value) {
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'number') return { doubleValue: value }
  return { stringValue: String(value ?? '') }
}

function fromFirestoreValue(field) {
  if (!field) return ''
  if ('booleanValue' in field) return field.booleanValue
  if ('integerValue' in field) return Number(field.integerValue)
  if ('doubleValue' in field) return Number(field.doubleValue)
  return field.stringValue ?? ''
}

function reminderToFields(reminder) {
  return {
    id: toFirestoreValue(reminder.id),
    userId: toFirestoreValue(reminder.userId),
    memoryId: toFirestoreValue(reminder.memoryId || ''),
    title: toFirestoreValue(reminder.title),
    note: toFirestoreValue(reminder.note || ''),
    reminderDate: toFirestoreValue(reminder.reminderDate),
    unlockDate: toFirestoreValue(reminder.unlockDate || ''),
    dismissed: toFirestoreValue(Boolean(reminder.dismissed)),
    createdAt: toFirestoreValue(reminder.createdAt || new Date().toISOString()),
    updatedAt: toFirestoreValue(reminder.updatedAt || new Date().toISOString()),
  }
}

function fieldsToReminder(doc) {
  const f = doc?.fields || {}
  const docId = doc?.name ? doc.name.split('/').pop() : ''
  return {
    id: fromFirestoreValue(f.id) || docId,
    userId: fromFirestoreValue(f.userId),
    memoryId: fromFirestoreValue(f.memoryId),
    title: fromFirestoreValue(f.title),
    note: fromFirestoreValue(f.note),
    reminderDate: fromFirestoreValue(f.reminderDate),
    unlockDate: fromFirestoreValue(f.unlockDate),
    dismissed: Boolean(fromFirestoreValue(f.dismissed)),
    createdAt: fromFirestoreValue(f.createdAt),
    updatedAt: fromFirestoreValue(f.updatedAt),
  }
}

function firestoreHeaders() {
  const token = getFirebaseIdToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export function canUseFirestoreReminders(user) {
  return Boolean(isFirebaseConfigured && !user?.isDemo && getFirebaseIdToken())
}

export async function firestoreFetchReminders(userId) {
  const url = `${getFirestoreBase()}:runQuery`
  const res = await fetch(url, {
    method: 'POST',
    headers: firestoreHeaders(),
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'reminders' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'userId' },
            op: 'EQUAL',
            value: { stringValue: userId },
          },
        },
      },
    }),
  })
  if (!res.ok) {
    throw new Error('Could not load reminders from Firebase Firestore.')
  }
  const rows = await res.json()
  return rows
    .filter((row) => row.document)
    .map((row) => fieldsToReminder(row.document))
    .sort((a, b) => new Date(a.reminderDate) - new Date(b.reminderDate))
}

export async function firestoreSaveReminder(reminder) {
  const url = `${getFirestoreBase()}/reminders/${encodeURIComponent(reminder.id)}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: firestoreHeaders(),
    body: JSON.stringify({ fields: reminderToFields(reminder) }),
  })
  if (!res.ok) {
    throw new Error('Could not save reminder to Firebase Firestore.')
  }
  const doc = await res.json()
  return fieldsToReminder(doc)
}

export async function firestoreDeleteReminder(reminderId) {
  const url = `${getFirestoreBase()}/reminders/${encodeURIComponent(reminderId)}`
  const res = await fetch(url, {
    method: 'DELETE',
    headers: firestoreHeaders(),
  })
  if (!res.ok && res.status !== 404) {
    throw new Error('Could not delete reminder from Firebase Firestore.')
  }
}
