import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { createSheetCloser, DIALOG_EXIT_MS } from './exit.ts'
import { prefersReducedMotion } from './motion.ts'

interface Props {
  /** Unique per page; used for the aria ids. */
  id: string
  title: string
  body: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Centred popup for destructive confirmations, over the page or over a Sheet (render it as a SIBLING of the
 * Sheet, never inside it). Esc / backdrop / Cancel cancel; focus starts on Cancel and returns to the opener.
 * Both callbacks run after the exit animation.
 */
export function ConfirmDialog({ id, title, body, confirmLabel, cancelLabel = 'Cancel', onConfirm, onCancel }: Props) {
  const [closing, setClosing] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const onCancelRef = useRef(onCancel)
  onCancelRef.current = onCancel
  const closer = useMemo(
    () => createSheetCloser(() => () => onCancelRef.current(), () => setClosing(true), () => (prefersReducedMotion() ? 0 : DIALOG_EXIT_MS)),
    [],
  )
  useEffect(() => closer.dispose, [closer])

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    cancelRef.current?.focus()
    return () => opener?.focus?.()
  }, [])

  // Capture phase: the topmost layer handles the key, so Esc never also closes a Sheet underneath.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        closer.request()
      } else if (e.key === 'Tab') {
        e.preventDefault()
        e.stopImmediatePropagation()
        ;(document.activeElement === cancelRef.current ? confirmRef : cancelRef).current?.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [closer])

  return (
    <div
      class={closing ? 'dialog-backdrop is-closing' : 'dialog-backdrop'}
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) closer.request()
      }}
    >
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-body`}>
        <h2 id={`${id}-title`} class="dialog-title">
          {title}
        </h2>
        <p id={`${id}-body`} class="dialog-body">
          {body}
        </p>
        <div class="actions">
          <button type="button" class="btn" ref={cancelRef} onClick={() => closer.request()}>
            {cancelLabel}
          </button>
          <button type="button" class="btn btn-danger" ref={confirmRef} onClick={() => closer.request(onConfirm)}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
