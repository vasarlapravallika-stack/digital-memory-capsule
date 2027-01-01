import { formatDate, getCapsuleProgress, getCountdownLabel, isMemoryLocked } from '../utils/dateUtils'
import {
  BellIcon,
  CalendarIcon,
  ClockIcon,
  EditIcon,
  EyeIcon,
  ImageIcon,
  LockIcon,
  TrashIcon,
  UnlockIcon,
  VideoIcon,
} from './Icons'

export default function MemoryCard({ memory, now, viewMode = 'grid', onView, onEdit, onDelete }) {
  const locked = isMemoryLocked(memory, now)
  const countdown = memory.deliveryDate ? getCountdownLabel(memory.deliveryDate, now) : ''
  const progress = locked ? getCapsuleProgress(memory.createdAt, memory.deliveryDate, now) : 100
  const hasPhoto = Boolean(memory.photoUrl)
  const hasVideo = Boolean(memory.videoUrl)

  return (
    <article
      className={`memory-card ${locked ? 'is-locked' : ''} ${
        viewMode === 'timeline' ? 'is-timeline-card' : ''
      }`}
    >
      <div
        className="memory-media clickable"
        onClick={() => onView(memory)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onView(memory)
          }
        }}
        aria-label={`Open ${memory.title}`}
      >
        {locked ? (
          <div className="locked-cover">
            <span className="locked-seal" aria-hidden="true">
              <LockIcon size={28} />
            </span>
            <strong>Sealed Capsule</strong>
            <span className="locked-countdown">{countdown}</span>
            <div
              className="seal-progress"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Time remaining until capsule opens"
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : hasPhoto ? (
          <img src={memory.photoUrl} alt={memory.title} className="memory-cover-img" />
        ) : hasVideo ? (
          <div className="video-cover">
            <video src={memory.videoUrl} className="memory-cover-video" muted preload="metadata" />
            <span className="video-overlay-pill">
              <VideoIcon size={15} /> Video Memory
            </span>
          </div>
        ) : (
          <div className="placeholder-cover">
            <span className="placeholder-initials" aria-hidden="true">
              {(memory.title || 'M').slice(0, 1).toUpperCase()}
            </span>
            <small>{memory.category || 'Memory'}</small>
          </div>
        )}

        <div className="media-top-badges">
          <span className="category-badge">{memory.category || 'Memory'}</span>
          {locked ? (
            <span className="status-badge locked">
              <LockIcon size={12} /> Locked
            </span>
          ) : (
            <span className="status-badge unlocked">
              <UnlockIcon size={12} /> Open
            </span>
          )}
        </div>

        {(hasPhoto || hasVideo) && !locked && (
          <div className="media-kind-pills">
            {hasPhoto && (
              <span className="media-pill" title="Contains photo">
                <ImageIcon size={12} /> Photo
              </span>
            )}
            {hasVideo && (
              <span className="media-pill" title="Contains video">
                <VideoIcon size={12} /> Video
              </span>
            )}
          </div>
        )}
      </div>

      <div className="memory-card-body">
        <div className="memory-meta-row">
          <span className="meta-item">
            <CalendarIcon size={13} />
            {formatDate(memory.date || memory.createdAt)}
          </span>
          {memory.deliveryDate && (
            <span className={`meta-item ${locked ? 'meta-accent' : ''}`}>
              <ClockIcon size={13} />
              {locked ? formatDate(memory.deliveryDate) : 'Delivered'}
            </span>
          )}
          {memory.reminderDate && (
            <span className="meta-item meta-reminder" title={`Reminder set for ${formatDate(memory.reminderDate)}`}>
              <BellIcon size={12} />
              Reminder
            </span>
          )}
        </div>

        <h3 className="memory-title">
          <button type="button" className="title-link-btn" onClick={() => onView(memory)}>
            {memory.title}
          </button>
        </h3>

        <p className="memory-excerpt">
          {locked
            ? `This time capsule is safely sealed until ${formatDate(
                memory.deliveryDate,
              )}. Come back then to reveal your saved message and media.`
            : memory.description}
        </p>

        <div className="memory-card-actions">
          <button
            type="button"
            className={`btn btn-sm ${locked ? 'btn-soft' : 'btn-primary'}`}
            onClick={() => onView(memory)}
          >
            <EyeIcon size={14} />
            <span>{locked ? 'Details' : 'View'}</span>
          </button>

          <div className="card-icon-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => onEdit(memory)}
              aria-label={`Edit ${memory.title}`}
              title="Edit memory"
            >
              <EditIcon size={15} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              onClick={() => onDelete(memory)}
              aria-label={`Delete ${memory.title}`}
              title="Delete memory"
            >
              <TrashIcon size={15} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
