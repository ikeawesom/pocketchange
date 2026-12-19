import type { ComponentChildren } from 'preact'
import { createContext } from 'preact'
import { useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { Close } from './Icons.tsx'
import { createSheetCloser } from './exit.ts'

/** Animated close for anything inside a Sheet: `useSheetClose()(after?)`; outside a Sheet it just runs `after`. */
const SheetCloseContext = createContext<(after?: () => void) => void>((after) => after?.())
export const useSheetClose = () => useContext(SheetCloseContext)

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
  const [closing, setClosing] = useState(false)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const closer = useMemo(() => createSheetCloser(() => () => closeRef.current(), () => setClosing(true)), [])
  useEffect(() => closer.dispose, [closer])
  const requestClose = closer.request

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => opener?.focus?.()
  }, [])

  // Esc closes even when focus has fallen out of the sheet (a tap on plain
  // text moves focus to <body> on mobile browsers).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      requestClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [requestClose])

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
    <SheetCloseContext.Provider value={requestClose}>
    <div class={closing ? 'sheet-backdrop is-closing' : 'sheet-backdrop'} onClick={() => requestClose()}>
      <div
        class={`${full ? 'sheet sheet-full' : 'sheet'}${closing ? ' is-closing' : ''}`}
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
          <button type="button" class="icon-btn" aria-label={`Close ${title}`} onClick={() => requestClose()}>
            <Close />
          </button>
        </div>
        <div class="sheet-body">{children}</div>
        {footer && <div class="sheet-foot">{footer}</div>}
      </div>
    </div>
    </SheetCloseContext.Provider>
  )
}
