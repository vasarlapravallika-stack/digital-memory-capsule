/**
 * Date formatting and time-capsule unlock helpers.
 */

/**
 * Safely parse date strings without UTC day-shift for YYYY-MM-DD inputs.
 */
export function parseLocalDate(dateString) {
  if (!dateString) return null
  if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    const [year, month, day] = dateString.split('-').map(Number)
    return new Date(year, month - 1, day)
  }
  const date = new Date(dateString)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(dateString) {
  const date = parseLocalDate(dateString)
  if (!date) return dateString || ''
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(dateString) {
  const date = parseLocalDate(dateString)
  if (!date) return dateString || ''
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function isMemoryLocked(memory, now = Date.now()) {
  if (!memory?.deliveryDate) return false
  const target = parseLocalDate(memory.deliveryDate)
  if (!target) return false
  return target.getTime() > now
}

export function getCapsuleProgress(createdAt, deliveryDate, now = Date.now()) {
  if (!deliveryDate) return 100
  const end = parseLocalDate(deliveryDate)?.getTime()
  const start = parseLocalDate(createdAt)?.getTime()
  if (!end || !start || end <= start) return now >= (end || 0) ? 100 : 0
  const pct = ((now - start) / (end - start)) * 100
  return Math.max(4, Math.min(100, Math.round(pct)))
}

export function getCountdownLabel(deliveryDate, now = Date.now()) {
  if (!deliveryDate) return ''
  const target = parseLocalDate(deliveryDate)?.getTime()
  if (!target) return ''

  const diff = target - now
  if (diff <= 0) return 'Unlocked'

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  const days = Math.floor(diff / day)
  if (days >= 365) {
    const years = Math.floor(days / 365)
    const remainingDays = days % 365
    if (remainingDays >= 30) {
      return `Opens in ${years}y ${Math.floor(remainingDays / 30)}mo`
    }
    return `Opens in ${years} ${years === 1 ? 'year' : 'years'}`
  }
  if (days >= 30) {
    const months = Math.floor(days / 30)
    return `Opens in ${months} ${months === 1 ? 'month' : 'months'}`
  }
  if (days >= 1) {
    return `Opens in ${days} ${days === 1 ? 'day' : 'days'}`
  }

  const hours = Math.floor(diff / hour)
  if (hours >= 1) {
    return `Opens in ${hours} ${hours === 1 ? 'hour' : 'hours'}`
  }

  const minutes = Math.max(1, Math.floor(diff / minute))
  return `Opens in ${minutes} ${minutes === 1 ? 'min' : 'mins'}`
}

export function toInputDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function toInputDateTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

export function addDaysToInputDateTime(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(9, 0, 0, 0)
  return toInputDateTime(d)
}

export function isReminderDue(reminder, now = Date.now()) {
  if (!reminder?.reminderDate || reminder.dismissed) return false
  const target = parseLocalDate(reminder.reminderDate)
  if (!target) return false
  return target.getTime() <= now
}

export function getReminderCountdownLabel(reminderDate, now = Date.now()) {
  if (!reminderDate) return ''
  const target = parseLocalDate(reminderDate)?.getTime()
  if (!target) return ''

  const diff = target - now
  if (diff <= 0) return 'Due now'

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  const days = Math.floor(diff / day)
  if (days >= 365) {
    const years = Math.floor(days / 365)
    return `In ${years} ${years === 1 ? 'year' : 'years'}`
  }
  if (days >= 30) {
    const months = Math.floor(days / 30)
    return `In ${months} ${months === 1 ? 'month' : 'months'}`
  }
  if (days >= 1) {
    return `In ${days} ${days === 1 ? 'day' : 'days'}`
  }

  const hours = Math.floor(diff / hour)
  if (hours >= 1) {
    return `In ${hours} ${hours === 1 ? 'hour' : 'hours'}`
  }

  const minutes = Math.max(1, Math.floor(diff / minute))
  return `In ${minutes} ${minutes === 1 ? 'min' : 'mins'}`
}

export function addMinutesToInputDateTime(minutes) {
  const d = new Date(Date.now() + minutes * 60 * 1000)
  return toInputDateTime(d)
}

export function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}
