import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'default'
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation()
  const titleId = useId()
  const messageId = useId()
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    confirmRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onCancel])

  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        className="of-scrim !z-[60]"
        aria-label={t('common.close')}
        onClick={onCancel}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="of-modal of-enter relative z-[70] w-full max-w-md"
      >
        <div className="border-b border-[color:var(--of-separator)] px-5 py-4">
          <p className="of-section-index">[ CONFIRM ]</p>
          <h2 id={titleId} className="of-title mt-1">
            {title}
          </h2>
        </div>
        <div className="px-5 py-4">
          <p id={messageId} className="of-body">
            {message}
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-[color:var(--of-separator)] px-5 py-4">
          <button type="button" className="of-btn-ghost" onClick={onCancel}>
            {cancelLabel ?? t('common.cancel')}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={tone === 'danger' ? 'of-btn-danger' : 'of-btn-primary'}
            onClick={onConfirm}
          >
            {confirmLabel ?? t('common.confirmAction')}
          </button>
        </div>
      </div>
    </div>
  )
}
