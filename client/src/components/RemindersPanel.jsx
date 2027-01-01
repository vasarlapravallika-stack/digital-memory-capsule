import { useMemo, useState } from 'react'
import {
  addMinutesToInputDateTime,
  formatDateTime,
  getReminderCountdownLabel,
  isReminderDue,
} from '../utils/dateUtils'
import {
  BellIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  PlusIcon,
  TrashIcon,
} from './Icons'

export default function RemindersPanel({
  reminders = [],
  memories = [],
  now,
  onAddReminder,
  onDismissReminder,
  onDeleteReminder,
  onOpenMemory,
}) {
  const [formOpen, setFormOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [reminderDate, setReminderDate] = useState(() => addMinutesToInputDateTime(60))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const activeReminders = useMemo(
    () =>
      reminders
        .filter((r) => !r.dismissed)
        .sort((a, b) => new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime()),
    [reminders],
  )

  const dueCount = useMemo(
    () => activeReminders.filter((r) => isReminderDue(r, now)).length,
    [activeReminders, now],
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!title.trim()) {
      setError('Please enter a reminder title.')
      return
    }
    if (!reminderDate) {
      setError('Please pick a reminder date and time.')
      return
    }
    setSaving(true)
    try {
      await onAddReminder({ title, note, reminderDate })
      setTitle('')
      setNote('')
      setReminderDate(addMinutesToInputDateTime(60))
      setFormOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save reminder.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="reminders-panel" aria-label="Upcoming reminders">
      <div className="reminders-head">
        <div>
          <p className="section-kicker">REMINDER CENTER</p>
          <div className="reminders-title-row">
            <h2>Upcoming Reminders</h2>
            {dueCount > 0 && (
              <span className="reminder-due-badge" role="status">
                {dueCount} due now
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-soft btn-sm"
          onClick={() => setFormOpen((prev) => !prev)}
        >
          <PlusIcon size={14} />
          <span>{formOpen ? 'Close' : 'Quick Reminder'}</span>
        </button>
      </div>

      {formOpen && (
        <form className="quick-reminder-form" onSubmit={handleSubmit}>
          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}
          <div className="quick-reminder-grid">
            <div className="field">
              <label htmlFor="qr-title">Reminder title</label>
              <input
                id="qr-title"
                type="text"
                maxLength={80}
                placeholder="e.g. Open graduation capsule"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="qr-date">Date &amp; time</label>
              <input
                id="qr-date"
                type="datetime-local"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="qr-note">Note (optional)</label>
            <input
              id="qr-note"
              type="text"
              maxLength={140}
              placeholder="Short note for when the notification pops up..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="quick-reminder-actions">
            <button
              type="button"
              className="preset-btn"
              onClick={() => setReminderDate(addMinutesToInputDateTime(1))}
            >
              Set 1 Min (Demo)
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save Reminder'}
            </button>
          </div>
        </form>
      )}

      {activeReminders.length === 0 ? (
        <div className="reminders-empty">
          <span className="reminders-empty-icon" aria-hidden="true">
            <BellIcon size={20} />
          </span>
          <div>
            <strong>No upcoming reminders yet</strong>
            <p>Set a reminder while creating a capsule or add a quick reminder above.</p>
          </div>
        </div>
      ) : (
        <div className="reminders-list">
          {activeReminders.slice(0, 6).map((reminder) => {
            const due = isReminderDue(reminder, now)
            const countdown = getReminderCountdownLabel(reminder.reminderDate, now)
            const linkedMemory = reminder.memoryId
              ? memories.find((m) => m.id === reminder.memoryId)
              : null

            return (
              <article
                key={reminder.id}
                className={`reminder-item ${due ? 'is-due' : ''}`}
              >
                <span className={`reminder-item-icon ${due ? 'due' : ''}`} aria-hidden="true">
                  <BellIcon size={17} />
                </span>

                <div className="reminder-item-body">
                  <div className="reminder-item-top">
                    <strong>{reminder.title}</strong>
                    <span className={`reminder-pill ${due ? 'due' : ''}`}>
                      <ClockIcon size={12} /> {countdown}
                    </span>
                  </div>
                  <p className="reminder-item-date">{formatDateTime(reminder.reminderDate)}</p>
                  {reminder.note && <p className="reminder-item-note">{reminder.note}</p>}
                </div>

                <div className="reminder-item-actions">
                  {linkedMemory && (
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onOpenMemory(linkedMemory)}
                      title="View linked capsule"
                      aria-label={`View ${linkedMemory.title}`}
                    >
                      <EyeIcon size={15} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onDismissReminder(reminder)}
                    title={due ? 'Mark notification read' : 'Dismiss reminder'}
                    aria-label={`Dismiss reminder ${reminder.title}`}
                  >
                    <CheckCircleIcon size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => onDeleteReminder(reminder.id)}
                    title="Delete reminder"
                    aria-label={`Delete reminder ${reminder.title}`}
                  >
                    <TrashIcon size={15} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
