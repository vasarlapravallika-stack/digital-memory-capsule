import { useEffect } from 'react'
import {
  formatDate,
  formatDateTime,
  getCapsuleProgress,
  getCountdownLabel,
  isMemoryLocked,
} from '../utils/dateUtils'
import {
  BellIcon,
  CalendarIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  LockIcon,
  TrashIcon,
  UnlockIcon,
} from './Icons'

export default function MemoryViewModal({ memory, now, onClose, onEdit, onDelete }) {
  useEffect(() => {
    if (!memory) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [memory, onClose])

  if (!memory) return null

  const locked = isMemoryLocked(memory, now)
  const countdown = memory.deliveryDate ? getCountdownLabel(memory.deliveryDate, now) : ''
  const progress = locked ? getCapsuleProgress(memory.createdAt, memory.deliveryDate, now) : 100

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <article
        className="modal-card view-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-memory-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close memory view">
          <CloseIcon size={18} />
        </button>

        <div className="view-badges">
          <span className="category-badge">{memory.category || 'Memory'}</span>
          {locked ? (
            <span className="status-badge locked">
              <LockIcon size={12} /> {countdown}
            </span>
          ) : (
            <span className="status-badge unlocked">
              <UnlockIcon size={12} /> Open Capsule
            </span>
          )}
        </div>

        <h2 id="view-memory-title" className="view-title">
          {memory.title}
        </h2>

        <div className="view-meta-row">
          <span>
            <CalendarIcon size={14} /> Memory Date: {formatDate(memory.date || memory.createdAt)}
          </span>
          {memory.deliveryDate && (
            <span>
              <ClockIcon size={14} /> Delivery Date: {formatDateTime(memory.deliveryDate)}
            </span>
          )}
          {memory.reminderDate && (
            <span>
              <BellIcon size={14} /> Reminder: {formatDateTime(memory.reminderDate)}
            </span>
          )}
        </div>

        {locked ? (
          <div className="view-locked-panel">
            <span className="locked-seal large" aria-hidden="true">
              <LockIcon size={34} />
            </span>
            <h3>This memory is waiting for its moment</h3>
            <p>
              Sealed safely until <strong>{formatDateTime(memory.deliveryDate)}</strong> ({countdown}).
              You can edit the delivery date anytime if you&apos;d like to open it sooner.
            </p>
            <div
              className="seal-progress large"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progress toward capsule unlock date"
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <small className="seal-progress-caption">{progress}% of the wait completed</small>
          </div>
        ) : (
          <>
            {(memory.photoUrl || memory.videoUrl) && (
              <div className="view-media-stack">
                {memory.photoUrl && (
                  <figure className="view-figure">
                    <div className="view-media-frame">
                      <img src={memory.photoUrl} alt={memory.title} />
                    </div>
                    {memory.photoName && <figcaption>{memory.photoName}</figcaption>}
                  </figure>
                )}
                {memory.videoUrl && (
                  <figure className="view-figure">
                    <video src={memory.videoUrl} controls preload="metadata" />
                    {memory.videoName && <figcaption>{memory.videoName}</figcaption>}
                  </figure>
                )}
              </div>
            )}

            <div className="view-story">
              <p>{memory.description}</p>
            </div>
          </>
        )}

        <div className="view-actions">
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              onClose()
              onEdit(memory)
            }}
          >
            <EditIcon size={15} />
            <span>Edit Memory</span>
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => {
              onClose()
              onDelete(memory)
            }}
          >
            <TrashIcon size={15} />
            <span>Delete</span>
          </button>
        </div>
      </article>
    </div>
  )
}
