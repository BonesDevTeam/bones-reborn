'use client'

import { useEffect, type ReactNode } from 'react'
import './Dialog.css'

export interface DialogProps {
  children: ReactNode
  labelledBy: string
  describedBy?: string
  closeLabel: string
  className: string
  backdropClassName: string
  closeOnEscape?: boolean
  onClose: () => void
}

export default function Dialog({
  children,
  labelledBy,
  describedBy,
  closeLabel,
  className,
  backdropClassName,
  closeOnEscape = true,
  onClose,
}: DialogProps) {
  useEffect(() => {
    if (!closeOnEscape) return undefined

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [closeOnEscape, onClose])

  return (
    <div
      className={`dialog-backdrop ${backdropClassName}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className={`dialog-panel ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
      >
        <button
          type="button"
          className="dialog-close"
          aria-label={closeLabel}
          onClick={onClose}
        >
          ×
        </button>
        <div className="dialog-content">{children}</div>
      </section>
    </div>
  )
}
