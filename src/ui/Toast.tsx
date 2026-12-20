import { useEffect, useRef, useState } from 'preact/hooks'
import { runExit, TOAST_EXIT_MS } from './exit.ts'
import { prefersReducedMotion } from './motion.ts'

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

  const dismissRef = useRef<() => void>(() => {})

  useEffect(() => {
    setLeaving(false)
    let cancel = () => {}
    let started = false
    const leave = () => {
      if (started) return
      started = true
      cancel = runExit(() => setLeaving(true), prefersReducedMotion() ? 0 : TOAST_EXIT_MS, onDismiss)
    }
    dismissRef.current = leave
    const t = window.setTimeout(leave, HIDE_MS)
    return () => {
      window.clearTimeout(t)
      cancel()
    }
  }, [id])

  return (
    <div
      class={leaving ? 'toast is-leaving' : 'toast'}
      role="status"
      aria-live="polite"
      onClick={() => dismissRef.current()}
    >
      <svg class="toast-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      <span class="toast-text">{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          class="btn btn-ghost"
          onClick={(e) => {
            e.stopPropagation()
            onAction()
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
