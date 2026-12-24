import { useEffect, useRef, useState } from 'preact/hooks'
import { runExit, TOAST_EXIT_MS } from './exit.ts'
import { prefersReducedMotion } from './motion.ts'

export type BadgeTone = 'ok' | 'warn'

interface Props {
  id: number
  message: string
  tone: BadgeTone
  onDismiss: () => void
}

const HIDE_MS: Record<BadgeTone, number> = { ok: 1300, warn: 3000 }

/** Centre popup for confirmations: springs in, the mark draws itself, then it fades. Tap to dismiss. */
export function ConfirmBadge({ id, message, tone, onDismiss }: Props) {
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
    const t = window.setTimeout(leave, HIDE_MS[tone])
    return () => {
      window.clearTimeout(t)
      cancel()
    }
  }, [id])

  return (
    <div class="confirm-pop-wrap" role="status" aria-live="polite">
      <div key={id} class={`confirm-pop confirm-pop-${tone}${leaving ? ' is-leaving' : ''}`} onClick={() => dismissRef.current()}>
        <span class="confirm-pop-ring" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path class="confirm-pop-mark" pathLength="1" d={tone === 'ok' ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 6v7.5M12 17.6v.1'} />
          </svg>
        </span>
        <span class="confirm-pop-text">{message}</span>
      </div>
    </div>
  )
}
