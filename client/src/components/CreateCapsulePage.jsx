import { useState } from 'react'
import {
  addDaysToInputDateTime,
  addMinutesToInputDateTime,
  parseLocalDate,
  toInputDate,
  toInputDateTime,
} from '../utils/dateUtils'
import { readFileAsDataUrl } from '../utils/storage'
import {
  ArrowLeftIcon,
  BellIcon,
  ImageIcon,
  LockIcon,
  SparkleIcon,
  UploadIcon,
  VideoIcon,
} from './Icons'

const CATEGORIES = ['Milestone', 'Travel', 'Family', 'Friends', 'Love', 'Future Self', 'Daily Joy']
const MAX_PHOTO_MB = 8
const MAX_VIDEO_MB = 25

const UNLOCK_PRESETS = [
  { label: '1 Week', days: 7 },
  { label: '1 Month', days: 30 },
  { label: '6 Months', days: 180 },
  { label: '1 Year', days: 365 },
]

const REMINDER_PRESETS = [
  { label: '1 Min (Demo)', minutes: 1 },
  { label: 'Tomorrow', days: 1 },
  { label: '1 Week', days: 7 },
  { label: '1 Month', days: 30 },
]

export default function CreateCapsulePage({ onSave, onCancel }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(() => toInputDate())
  const [category, setCategory] = useState('Milestone')

  const [isTimeCapsule, setIsTimeCapsule] = useState(true)
  const [deliveryDate, setDeliveryDate] = useState(() => addDaysToInputDateTime(30))

  const [enableReminder, setEnableReminder] = useState(true)
  const [reminderDate, setReminderDate] = useState(() => addDaysToInputDateTime(30))
  const [reminderNote, setReminderNote] = useState('')

  const [photoUrl, setPhotoUrl] = useState('')
  const [photoName, setPhotoName] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoName, setVideoName] = useState('')
  const [dragTarget, setDragTarget] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [minDateTime] = useState(() => toInputDateTime(new Date(Date.now() + 60 * 1000)))

  const processPhotoFile = async (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file (JPG, PNG, WebP, or GIF).')
      return
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setError(`Photo is too large. Please select an image under ${MAX_PHOTO_MB} MB.`)
      return
    }
    try {
      setError('')
      const dataUrl = await readFileAsDataUrl(file)
      setPhotoUrl(dataUrl)
      setPhotoName(file.name)
    } catch (err) {
      setError(err.message)
    }
  }

  const processVideoFile = async (file) => {
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setError('Please choose a valid video file (MP4, WebM, or MOV).')
      return
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setError(`Video is too large. Please select a clip under ${MAX_VIDEO_MB} MB.`)
      return
    }
    try {
      setError('')
      const dataUrl = await readFileAsDataUrl(file)
      setVideoUrl(dataUrl)
      setVideoName(file.name)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDrop = async (kind, e) => {
    e.preventDefault()
    setDragTarget('')
    const file = e.dataTransfer?.files?.[0]
    if (!file) return
    if (kind === 'photo') await processPhotoFile(file)
    else await processVideoFile(file)
  }

  const handleToggleCapsule = (checked) => {
    setIsTimeCapsule(checked)
    if (checked && !deliveryDate) {
      setDeliveryDate(addDaysToInputDateTime(30))
    }
    if (!checked) {
      setDeliveryDate('')
    }
  }

  const handleToggleReminder = (checked) => {
    setEnableReminder(checked)
    if (checked && !reminderDate) {
      setReminderDate(deliveryDate || addDaysToInputDateTime(7))
    }
    if (!checked) {
      setReminderDate('')
      setReminderNote('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!title.trim()) {
      setError('Please enter a capsule title.')
      return
    }
    if (!description.trim()) {
      setError('Please write your personal message for this capsule.')
      return
    }
    if (!date) {
      setError('Please choose the memory date.')
      return
    }

    if (isTimeCapsule) {
      const target = parseLocalDate(deliveryDate)
      if (!target) {
        setError('Please select a valid unlock date and time.')
        return
      }
      if (target.getTime() <= Date.now()) {
        setError('Unlock date must be in the future to seal your capsule.')
        return
      }
    }

    if (enableReminder) {
      const remTarget = parseLocalDate(reminderDate)
      if (!remTarget) {
        setError('Please select a valid reminder date and time.')
        return
      }
    }

    setSaving(true)
    try {
      await onSave({
        title,
        description,
        date,
        category,
        deliveryDate: isTimeCapsule ? deliveryDate : '',
        reminderDate: enableReminder ? reminderDate : '',
        reminderNote: enableReminder ? reminderNote : '',
        photoUrl,
        photoName,
        videoUrl,
        videoName,
      })
    } catch (err) {
      setError(err.message || 'Could not create capsule. Please try again.')
      setSaving(false)
    }
  }

  return (
    <main className="create-capsule-page">
      <div className="create-page-header">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          <ArrowLeftIcon size={16} />
          <span>Back to Dashboard</span>
        </button>

        <div className="create-page-title">
          <p className="section-kicker">NEW TIME CAPSULE</p>
          <h1>
            Create a <span className="gradient-text">Memory Capsule</span>
          </h1>
          <p>
            Save your personal message, photos, and videos, choose when the capsule unlocks, and
            set a reminder so you never miss the moment.
          </p>
        </div>
      </div>

      <section className="create-capsule-card">
        {error && (
          <div className="form-alert" role="alert">
            {error}
          </div>
        )}

        <form className="memory-form" onSubmit={handleSubmit}>
          <div className="form-grid-two">
            <div className="field">
              <label htmlFor="cap-title">Capsule title</label>
              <input
                id="cap-title"
                type="text"
                maxLength={80}
                placeholder="e.g. College Graduation Letter"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <span className="field-hint">{title.length} / 80</span>
            </div>

            <div className="field">
              <label htmlFor="cap-date">Memory date</label>
              <input
                id="cap-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label>Category</label>
            <div className="chip-group">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip ${category === item ? 'active' : ''}`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="cap-message">Personal message</label>
            <textarea
              id="cap-message"
              rows={5}
              maxLength={2500}
              placeholder="Dear future me, friends, or family..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <span className="field-hint">{description.length} / 2500</span>
          </div>

          <div className="upload-grid">
            <div className="upload-box">
              <label
                className={`upload-drop ${dragTarget === 'photo' ? 'dragging' : ''}`}
                htmlFor="cap-photo"
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragTarget('photo')
                }}
                onDragLeave={() => setDragTarget('')}
                onDrop={(e) => handleDrop('photo', e)}
              >
                <span className="upload-icon">
                  {dragTarget === 'photo' ? <UploadIcon size={20} /> : <ImageIcon size={20} />}
                </span>
                <strong>{photoUrl ? 'Replace Photo' : 'Upload or Drop Photo'}</strong>
                <small>JPG, PNG, WebP (up to {MAX_PHOTO_MB} MB)</small>
                <input
                  id="cap-photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    await processPhotoFile(file)
                  }}
                />
              </label>
              {photoUrl && (
                <div className="upload-preview">
                  <img src={photoUrl} alt="Capsule photo preview" />
                  <div className="upload-preview-meta">
                    <span>{photoName || 'Attached photo'}</span>
                    <button
                      type="button"
                      className="inline-danger-btn"
                      onClick={() => {
                        setPhotoUrl('')
                        setPhotoName('')
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="upload-box">
              <label
                className={`upload-drop ${dragTarget === 'video' ? 'dragging' : ''}`}
                htmlFor="cap-video"
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragTarget('video')
                }}
                onDragLeave={() => setDragTarget('')}
                onDrop={(e) => handleDrop('video', e)}
              >
                <span className="upload-icon video">
                  {dragTarget === 'video' ? <UploadIcon size={20} /> : <VideoIcon size={20} />}
                </span>
                <strong>{videoUrl ? 'Replace Video' : 'Upload or Drop Video'}</strong>
                <small>MP4, WebM, MOV (up to {MAX_VIDEO_MB} MB)</small>
                <input
                  id="cap-video"
                  type="file"
                  accept="video/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    await processVideoFile(file)
                  }}
                />
              </label>
              {videoUrl && (
                <div className="upload-preview">
                  <video src={videoUrl} controls preload="metadata" />
                  <div className="upload-preview-meta">
                    <span>{videoName || 'Attached video'}</span>
                    <button
                      type="button"
                      className="inline-danger-btn"
                      onClick={() => {
                        setVideoUrl('')
                        setVideoName('')
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="schedule-grid">
            <div className="capsule-toggle-card">
              <div className="capsule-toggle-head">
                <div className="capsule-toggle-info">
                  <span className="capsule-toggle-icon" aria-hidden="true">
                    <LockIcon size={18} />
                  </span>
                  <div>
                    <strong>Unlock Date (Time Lock)</strong>
                    <p>Seal this capsule until a special future date &amp; time.</p>
                  </div>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={isTimeCapsule}
                    onChange={(e) => handleToggleCapsule(e.target.checked)}
                  />
                  <span className="slider" />
                </label>
              </div>

              {isTimeCapsule && (
                <div className="capsule-schedule-body">
                  <div className="field">
                    <label htmlFor="cap-unlock">Select unlock date &amp; time</label>
                    <input
                      id="cap-unlock"
                      type="datetime-local"
                      min={minDateTime}
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="preset-row">
                    <span className="preset-label">Quick pick:</span>
                    {UNLOCK_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        className="preset-btn"
                        onClick={() => setDeliveryDate(addDaysToInputDateTime(preset.days))}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="capsule-toggle-card reminder-card">
              <div className="capsule-toggle-head">
                <div className="capsule-toggle-info">
                  <span className="capsule-toggle-icon reminder" aria-hidden="true">
                    <BellIcon size={18} />
                  </span>
                  <div>
                    <strong>Reminder Notification</strong>
                    <p>Get an in-app notification when this reminder is due.</p>
                  </div>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={enableReminder}
                    onChange={(e) => handleToggleReminder(e.target.checked)}
                  />
                  <span className="slider" />
                </label>
              </div>

              {enableReminder && (
                <div className="capsule-schedule-body">
                  <div className="field">
                    <label htmlFor="cap-reminder-date">Set reminder date &amp; time</label>
                    <input
                      id="cap-reminder-date"
                      type="datetime-local"
                      value={reminderDate}
                      onChange={(e) => setReminderDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="cap-reminder-note">Reminder note (optional)</label>
                    <input
                      id="cap-reminder-note"
                      type="text"
                      maxLength={140}
                      placeholder="e.g. Open this capsule with friends!"
                      value={reminderNote}
                      onChange={(e) => setReminderNote(e.target.value)}
                    />
                  </div>
                  <div className="preset-row">
                    <span className="preset-label">Quick pick:</span>
                    {REMINDER_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        className="preset-btn"
                        onClick={() =>
                          setReminderDate(
                            preset.minutes
                              ? addMinutesToInputDateTime(preset.minutes)
                              : addDaysToInputDateTime(preset.days),
                          )
                        }
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="modal-actions create-actions">
            <button type="button" className="btn btn-soft" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
              <SparkleIcon size={16} />
              <span>{saving ? 'Saving Capsule...' : 'Save Memory Capsule'}</span>
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}
