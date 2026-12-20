/**
 * Date formatting and time-capsule unlock helpers.
 */

export function formatDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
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
  const target = new Date(memory.deliveryDate).getTime()
  if (Number.isNaN(target)) return false
  return target > now
}

export function getCountdownLabel(deliveryDate, now = Date.now()) {
  if (!deliveryDate) return ''
  const target = new Date(deliveryDate).getTime()
  if (Number.isNaN(target)) return ''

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

export function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}
