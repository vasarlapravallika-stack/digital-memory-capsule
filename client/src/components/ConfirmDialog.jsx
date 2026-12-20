import { useEffect } from 'react'
import { CloseIcon, TrashIcon } from './Icons'

export default function ConfirmDialog({ open, title, description, confirmLabel = 'Delete', onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="modal-backdrop" onClick={onCancel} role="presentation">
      <div
        className="modal-card confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal-close-btn" onClick={onCancel} aria-label="Close dialog">
          <CloseIcon size={18} />
        </button>

        <div className="confirm-icon" aria-hidden="true">
          <TrashIcon size={24} />
        </div>
        <h3 id="confirm-title">{title}</h3>
        <p id="confirm-desc">{description}</p>

        <div className="confirm-actions">
          <button type="button" className="btn btn-soft" onClick={onCancel}>
            Keep Memory
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
