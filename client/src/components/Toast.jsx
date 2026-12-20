import { useEffect } from 'react'
import { CloseIcon } from './Icons'

export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(onDismiss, 3600)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  return (
    <div className={`toast toast-${toast.type || 'success'}`} role="status" aria-live="polite">
      <span className="toast-dot" aria-hidden="true" />
      <span className="toast-message">{toast.message}</span>
      <button type="button" className="toast-close" onClick={onDismiss} aria-label="Dismiss notification">
        <CloseIcon size={14} />
      </button>
    </div>
  )
}
