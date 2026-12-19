import { useEffect, useState } from 'preact/hooks'
import { runExit, TOAST_EXIT_MS } from './exit.ts'

interface Props {
  id: number
  message: string
  actionLabel?: string
  onAction?: () => void
  onDismiss: () => void
}

const HIDE_MS = 6000

export function Toast({ id, message, actionLabel, onAction, onDismiss }: Props) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    setLeaving(false)
    let cancel = () => {}
    const t = window.setTimeout(() => {
      cancel = runExit(() => setLeaving(true), TOAST_EXIT_MS, onDismiss)
    }, HIDE_MS)
    return () => {
      window.clearTimeout(t)
      cancel()
    }
  }, [id])

  return (
    <div class={leaving ? 'toast is-leaving' : 'toast'} role="status" aria-live="polite">
      <span class="toast-text">{message}</span>
      {actionLabel && onAction && (
        <button type="button" class="btn btn-ghost" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
