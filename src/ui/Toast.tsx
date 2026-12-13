import { useEffect } from 'preact/hooks'

interface Props {
  id: number
  message: string
  actionLabel?: string
  onAction?: () => void
  onDismiss: () => void
}

const HIDE_MS = 6000

export function Toast({ id, message, actionLabel, onAction, onDismiss }: Props) {
  useEffect(() => {
    const t = window.setTimeout(onDismiss, HIDE_MS)
    return () => window.clearTimeout(t)
  }, [id])

  return (
    <div class="toast" role="status" aria-live="polite">
      <span class="toast-text">{message}</span>
      {actionLabel && onAction && (
        <button type="button" class="btn btn-ghost" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
