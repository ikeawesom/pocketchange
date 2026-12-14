import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { Close } from './Icons.tsx'

interface Props {
  id: string
  title: string
  onClose: () => void
  full?: boolean
  /** Actions pinned below the scrolling body, always visible however long the content is. */
  footer?: ComponentChildren
  /** `data-tour` anchor on the whole sheet panel, for tours that spotlight the sheet. */
  tourId?: string
  children?: ComponentChildren
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Bottom sheet: modal dialog, Esc closes, Tab trapped, focus returns to the opener. */
export function Sheet({ id, title, onClose, full, footer, tourId, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => opener?.focus?.()
  }, [])

  // Esc closes even when focus has fallen out of the sheet (a tap on plain
  // text moves focus to <body> on mobile browsers).
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !ref.current) return
    const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (items.length === 0) {
      e.preventDefault()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === ref.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <div
        class={full ? 'sheet sheet-full' : 'sheet'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        data-tour={tourId}
        ref={ref}
        onKeyDown={onKeyDown}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="sheet-head">
          <h2 id={`${id}-title`} class="sheet-title">
            {title}
          </h2>
          <button type="button" class="icon-btn" aria-label={`Close ${title}`} onClick={onClose}>
            <Close />
          </button>
        </div>
        <div class="sheet-body">{children}</div>
        {footer && <div class="sheet-foot">{footer}</div>}
      </div>
    </div>
  )
}
