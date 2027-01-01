import { useEffect, useState } from 'react'
import {
  addDaysToInputDateTime,
  addMinutesToInputDateTime,
  parseLocalDate,
  toInputDate,
  toInputDateTime,
} from '../utils/dateUtils'
import { readFileAsDataUrl } from '../utils/storage'
import { BellIcon, CloseIcon, LockIcon, UploadIcon, VideoIcon, ImageIcon } from './Icons'

const CATEGORIES = ['Milestone', 'Travel', 'Family', 'Friends', 'Love', 'Future Self', 'Daily Joy']
const MAX_PHOTO_MB = 8
const MAX_VIDEO_MB = 25

const QUICK_UNLOCK_PRESETS = [
  { label: '1 Week', days: 7 },
  { label: '1 Month', days: 30 },
  { label: '6 Months', days: 180 },
  { label: '1 Year', days: 365 },
]

export default function MemoryFormModal({ initialMemory, onClose, onSave }) {
  const isEditing = Boolean(initialMemory)
  const isServerRedacted = Boolean(initialMemory?.isLocked && !initialMemory?.description)
  const [title, setTitle] = useState(initialMemory?.title || '')
  const [description, setDescription] = useState(initialMemory?.description || '')
  const [date, setDate] = useState(initialMemory?.date || toInputDate())
  const [category, setCategory] = useState(initialMemory?.category || 'Milestone')
  const [isTimeCapsule, setIsTimeCapsule] = useState(Boolean(initialMemory?.deliveryDate))
  const [deliveryDate, setDeliveryDate] = useState(initialMemory?.deliveryDate || '')
  const [enableReminder, setEnableReminder] = useState(Boolean(initialMemory?.reminderDate))
  const [reminderDate, setReminderDate] = useState(initialMemory?.reminderDate || '')
  const [reminderNote, setReminderNote] = useState(initialMemory?.reminderNote || '')
  const [photoUrl, setPhotoUrl] = useState(initialMemory?.photoUrl || '')
  const [photoName, setPhotoName] = useState(initialMemory?.photoName || '')
  const [videoUrl, setVideoUrl] = useState(initialMemory?.videoUrl || '')
  const [videoName, setVideoName] = useState(initialMemory?.videoName || '')
  const [dragTarget, setDragTarget] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [minDateTime] = useState(() => toInputDateTime(new Date(Date.now() + 60 * 1000)))

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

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

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    await processPhotoFile(file)
  }

  const handleVideoChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    await processVideoFile(file)
  }

  const handleDrop = async (kind, e) => {
    e.preventDefault()
    setDragTarget('')
    const file = e.dataTransfer?.files?.[0]
    if (!file) return
    if (kind === 'photo') {
      await processPhotoFile(file)
    } else {
      await processVideoFile(file)
    }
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
      setError('Please give your memory a title.')
      return
    }
    if (!isServerRedacted && !description.trim()) {
      setError('Please write a short description or personal message.')
      return
    }
    if (!date) {
      setError('Please select the date of this memory.')
      return
    }
    if (isTimeCapsule) {
      if (!deliveryDate) {
        setError('Please pick a future delivery date, or turn off the time capsule toggle.')
        return
      }
      const target = parseLocalDate(deliveryDate)
      if (!target) {
        setError('Please enter a valid delivery date and time.')
        return
      }
      // Require future timestamp when creating a new sealed capsule
      if (!isEditing && target.getTime() <= Date.now()) {
        setError('Please choose a future delivery date and time to seal this time capsule.')
        return
      }
    }

    if (enableReminder) {
      const remTarget = parseLocalDate(reminderDate)
      if (!remTarget) {
        setError('Please enter a valid reminder date and time.')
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
      setError(err.message || 'Could not save this memory. Please try again.')
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card form-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <p className="section-kicker">{isEditing ? 'UPDATE KEEPSAKE' : 'NEW KEEPSAKE'}</p>
            <h2 id="memory-form-title">{isEditing ? 'Edit Memory' : 'Capture a New Memory'}</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close form">
            <CloseIcon size={18} />
          </button>
        </div>

        {error && (
          <div className="form-alert" role="alert">
            {error}
          </div>
        )}

        <form className="memory-form" onSubmit={handleSubmit}>
          <div className="form-grid-two">
            <div className="field">
              <label htmlFor="mem-title">Memory title</label>
              <input
                id="mem-title"
                type="text"
                maxLength={80}
                placeholder="e.g. Graduation Day Celebration"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <span className="field-hint">{title.length} / 80</span>
            </div>

            <div className="field">
              <label htmlFor="mem-date">Memory date</label>
              <input
                id="mem-date"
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
            <label htmlFor="mem-description">Description &amp; personal message</label>
            <textarea
              id="mem-description"
              rows={4}
              maxLength={2500}
              placeholder={
                isServerRedacted
                  ? 'Sealed content is hidden until unlock date. Leave blank to preserve your saved message.'
                  : 'Write what happened, how you felt, or a message for your future self...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required={!isServerRedacted}
            />
            <span className="field-hint">{description.length} / 2500</span>
          </div>

          <div className="upload-grid">
            <div className="upload-box">
              <label
                className={`upload-drop ${dragTarget === 'photo' ? 'dragging' : ''}`}
                htmlFor="mem-photo"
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
                  id="mem-photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handlePhotoChange}
                />
              </label>
              {photoUrl && (
                <div className="upload-preview">
                  <img src={photoUrl} alt="Selected preview" />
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
                htmlFor="mem-video"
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
                  id="mem-video"
                  type="file"
                  accept="video/*"
                  className="sr-only"
                  onChange={handleVideoChange}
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

          <div className="capsule-toggle-card">
            <div className="capsule-toggle-head">
              <div className="capsule-toggle-info">
                <span className="capsule-toggle-icon" aria-hidden="true">
                  <LockIcon size={18} />
                </span>
                <div>
                  <strong>Seal as a Future Time Capsule</strong>
                  <p>Hide this memory until a special future delivery date &amp; time.</p>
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
                  <label htmlFor="mem-delivery">Future delivery date &amp; time</label>
                  <input
                    id="mem-delivery"
                    type="datetime-local"
                    min={isEditing ? undefined : minDateTime}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    required
                  />
                </div>
                <div className="preset-row">
                  <span className="preset-label">Quick pick:</span>
                  {QUICK_UNLOCK_PRESETS.map((preset) => (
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
                  <strong>Set a Reminder Notification</strong>
                  <p>Display an upcoming reminder and notify me when it becomes due.</p>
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
                  <label htmlFor="mem-reminder-date">Reminder date &amp; time</label>
                  <input
                    id="mem-reminder-date"
                    type="datetime-local"
                    value={reminderDate}
                    onChange={(e) => setReminderDate(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="mem-reminder-note">Reminder note (optional)</label>
                  <input
                    id="mem-reminder-note"
                    type="text"
                    maxLength={140}
                    placeholder="e.g. Time to revisit this memory!"
                    value={reminderNote}
                    onChange={(e) => setReminderNote(e.target.value)}
                  />
                </div>
                <div className="preset-row">
                  <span className="preset-label">Quick pick:</span>
                  <button
                    type="button"
                    className="preset-btn"
                    onClick={() => setReminderDate(addMinutesToInputDateTime(1))}
                  >
                    1 Min (Demo)
                  </button>
                  <button
                    type="button"
                    className="preset-btn"
                    onClick={() => setReminderDate(addDaysToInputDateTime(1))}
                  >
                    Tomorrow
                  </button>
                  <button
                    type="button"
                    className="preset-btn"
                    onClick={() => setReminderDate(addDaysToInputDateTime(7))}
                  >
                    1 Week
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-soft" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Memory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
