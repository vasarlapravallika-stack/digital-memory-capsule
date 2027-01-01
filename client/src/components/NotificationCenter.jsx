import { useEffect, useRef, useState } from 'react'
import { formatDateTime, getReminderCountdownLabel, isReminderDue } from '../utils/dateUtils'
import { BellIcon, CheckCircleIcon } from './Icons'

export default function NotificationCenter({
  reminders = [],
  now,
  onDismiss,
  onMarkAllRead,
  onOpenDashboard,
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const active = reminders.filter((r) => !r.dismissed)
  const due = active.filter((r) => isReminderDue(r, now))
  const upcoming = active.filter((r) => !isReminderDue(r, now)).slice(0, 3)

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside)
      document.addEventListener('keydown', handleEsc)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  return (
    <div className="notif-center" ref={containerRef}>
      <button
        type="button"
        className={`notif-bell-btn ${due.length > 0 ? 'has-due' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Reminders and notifications${due.length > 0 ? `, ${due.length} due` : ''}`}
        title="Reminders & notifications"
      >
        <BellIcon size={18} />
        {due.length > 0 && <span className="notif-badge">{due.length}</span>}
      </button>

      {open && (
        <div className="notif-dropdown" role="dialog" aria-label="Reminder notifications">
          <div className="notif-dropdown-head">
            <div>
              <strong>Notifications</strong>
              <small>
                {due.length > 0 ? `${due.length} due now` : 'All caught up'}
              </small>
            </div>
            {due.length > 0 && (
              <button
                type="button"
                className="inline-link-btn"
                onClick={() => onMarkAllRead?.(due)}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-dropdown-body">
            {due.length === 0 && upcoming.length === 0 ? (
              <p className="notif-empty">No reminders scheduled right now.</p>
            ) : (
              <>
                {due.length > 0 && (
                  <div className="notif-group">
                    <span className="notif-group-label">Due Now</span>
                    {due.map((item) => (
                      <div key={item.id} className="notif-row due">
                        <div className="notif-row-text">
                          <strong>{item.title}</strong>
                          <small>{item.note || formatDateTime(item.reminderDate)}</small>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => onDismiss?.(item)}
                          title="Mark as read"
                          aria-label={`Mark ${item.title} as read`}
                        >
                          <CheckCircleIcon size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {upcoming.length > 0 && (
                  <div className="notif-group">
                    <span className="notif-group-label">Coming Up</span>
                    {upcoming.map((item) => (
                      <div key={item.id} className="notif-row">
                        <div className="notif-row-text">
                          <strong>{item.title}</strong>
                          <small>
                            {getReminderCountdownLabel(item.reminderDate, now)} ·{' '}
                            {formatDateTime(item.reminderDate)}
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="notif-dropdown-foot">
            <button
              type="button"
              className="btn btn-soft btn-sm btn-block"
              onClick={() => {
                setOpen(false)
                onOpenDashboard?.()
              }}
            >
              View Dashboard Reminders
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
