import { useEffect, useRef } from 'react'
import { CloseIcon } from './Icons'

export default function Toast({ toast, onDismiss }) {
  const onDismissRef = useRef(onDismiss)

  useEffect(() => {
    onDismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => onDismissRef.current?.(), 3600)
    return () => clearTimeout(timer)
  }, [toast])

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
