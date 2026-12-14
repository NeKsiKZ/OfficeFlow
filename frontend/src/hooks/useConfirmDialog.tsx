import { useRef, useState, type ReactNode } from 'react'
import {
  ConfirmDialog,
  type ConfirmDialogProps,
} from '../components/ui/ConfirmDialog'

type ConfirmOptions = {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: ConfirmDialogProps['tone']
}

type PendingConfirm = ConfirmOptions & {
  resolve: (value: boolean) => void
}

export function useConfirmDialog(): {
  confirm: (options: ConfirmOptions) => Promise<boolean>
  dialog: ReactNode
} {
  const [pending, setPending] = useState<PendingConfirm | null>(null)
  const pendingRef = useRef<PendingConfirm | null>(null)

  function close(result: boolean) {
    const current = pendingRef.current
    pendingRef.current = null
    setPending(null)
    current?.resolve(result)
  }

  function confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const next: PendingConfirm = { ...options, resolve }
      pendingRef.current = next
      setPending(next)
    })
  }

  const dialog = (
    <ConfirmDialog
      open={pending != null}
      title={pending?.title ?? ''}
      message={pending?.message ?? ''}
      confirmLabel={pending?.confirmLabel}
      cancelLabel={pending?.cancelLabel}
      tone={pending?.tone ?? 'danger'}
      onConfirm={() => close(true)}
      onCancel={() => close(false)}
    />
  )

  return { confirm, dialog }
}
