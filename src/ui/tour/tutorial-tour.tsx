import { createPortal } from 'preact/compat'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { TourStep } from './tour-types.ts'
import './tour.css'

const PAD = 6
const GAP = 12
const EDGE = 16
/** Rough card height used before the card is measured. */
const CARD_ESTIMATE = 180

interface Box {
  top: number
  left: number
  width: number
  height: number
}

/** First visible match: a name may exist more than once (e.g. per-screen copies). */
export function findTarget(target: string | undefined): HTMLElement | null {
  if (!target) return null
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`))) {
    if (el.getClientRects().length > 0) return el
  }
  return null
}

/** Drops steps whose target is not visible right now; centred steps stay. */
export function visibleSteps(steps: TourStep[]): TourStep[] {
  return steps.filter((s) => !s.target || findTarget(s.target) !== null)
}

/**
 * A guided tour: a dimmer with a spotlight cut around the step's `data-tour` target and a
 * card beside it. Escape skips (counts as finishing). Mount it only once targets are laid out.
 * Screens scroll inside `.main`, not the window, so targets are brought into view with
 * scrollIntoView rather than window.scrollTo; the shared title bar sits above `.main`.
 */
export function TutorialTour({ steps, onFinish }: { steps: TourStep[]; onFinish: () => void }) {
  const [index, setIndex] = useState(0)
  const step = steps[Math.min(index, steps.length - 1)]
  const last = index === steps.length - 1
  const target = step.target

  const [hole, setHole] = useState<Box | null>(null)
  const [viewport, setViewport] = useState({ w: 0, h: 0 })
  const [cardH, setCardH] = useState(CARD_ESTIMATE)
  const card = useRef<HTMLDivElement>(null)
  const close = useCallback(() => onFinish(), [onFinish])

  useLayoutEffect(() => {
    const el = findTarget(target)
    const measure = () => {
      setViewport({ w: document.documentElement.clientWidth, h: window.innerHeight })
      if (!el) return setHole(null)
      const r = el.getBoundingClientRect()
      setHole({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 })
    }
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'auto' })
    measure()
    const ro = new ResizeObserver(measure)
    if (el) ro.observe(el)
    ro.observe(document.body)
    // Capture: scrolling happens in an inner container, which does not bubble.
    window.addEventListener('scroll', measure, { passive: true, capture: true })
    window.addEventListener('resize', measure)
    // A target inside a sheet is measured mid slide-in; re-measure once motion settles.
    document.addEventListener('animationend', measure, true)
    document.addEventListener('transitionend', measure, true)
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
      document.removeEventListener('animationend', measure, true)
      document.removeEventListener('transitionend', measure, true)
    }
  }, [index, target])

  useLayoutEffect(() => {
    const el = card.current
    if (!el) return
    const ro = new ResizeObserver(() => setCardH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Each step moves focus to its main button.
  useEffect(() => {
    card.current?.querySelector<HTMLElement>('[data-primary]')?.focus({ preventScroll: true })
  }, [index])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation() // keep Pay's Escape-clears-price and sheet Escape from also firing
        close()
        return
      }
      if (e.key !== 'Tab' || !card.current) return
      const focusable = Array.from(card.current.querySelectorAll<HTMLElement>('button:not([disabled])'))
      if (focusable.length === 0) return
      const first = focusable[0]
      const end = focusable[focusable.length - 1]
      const inside = card.current.contains(document.activeElement)
      if (e.shiftKey && (!inside || document.activeElement === first)) {
        e.preventDefault()
        end.focus()
      } else if (!e.shiftKey && (!inside || document.activeElement === end)) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [close])

  // Card placement: below the target if it fits, else above, else pinned to the bottom edge.
  const cardW = Math.min(360, viewport.w - EDGE * 2)
  let cardTop: number
  let cardLeft = (viewport.w - cardW) / 2
  let caret: { side: 'top' | 'bottom'; left: number } | null = null
  if (!hole) {
    cardTop = (viewport.h - cardH) / 2
  } else {
    const centre = hole.left + hole.width / 2
    cardLeft = Math.min(Math.max(centre - cardW / 2, EDGE), viewport.w - cardW - EDGE)
    const caretLeft = Math.min(Math.max(centre - cardLeft, 20), cardW - 20)
    if (hole.top + hole.height + GAP + cardH <= viewport.h - EDGE) {
      cardTop = hole.top + hole.height + GAP
      caret = { side: 'top', left: caretLeft }
    } else if (hole.top - GAP - cardH >= EDGE) {
      cardTop = hole.top - GAP - cardH
      caret = { side: 'bottom', left: caretLeft }
    } else {
      cardTop = viewport.h - cardH - EDGE
    }
  }

  return createPortal(
    <div class="tour-overlay">
      <svg class="tour-svg" aria-hidden="true">
        <defs>
          <mask id="tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {hole && <rect x={hole.left} y={hole.top} width={hole.width} height={hole.height} rx={14} fill="black" />}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgb(0 0 0 / 0.65)" mask="url(#tour-mask)" />
        {hole && (
          <rect class="tour-ring" x={hole.left} y={hole.top} width={hole.width} height={hole.height} rx={14} fill="none" />
        )}
      </svg>
      <div
        ref={card}
        class="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        style={{ top: cardTop, left: cardLeft, width: cardW }}
      >
        {caret && <span class={`tour-caret tour-caret-${caret.side}`} style={{ left: caret.left - 6 }} aria-hidden="true" />}
        <div key={step.id} class="tour-text">
          <p class="tour-counter">
            {index + 1} of {steps.length}
          </p>
          <h2 id="tour-title" class="tour-title">
            {step.title}
          </h2>
          <p id="tour-body" class="tour-body">
            {step.body}
          </p>
        </div>
        <div class="tour-actions">
          {last ? (
            <span />
          ) : (
            <button type="button" class="btn btn-ghost" onClick={close}>
              Skip
            </button>
          )}
          <div class="tour-actions-right">
            {index > 0 && (
              <button type="button" class="btn" onClick={() => setIndex(index - 1)}>
                Back
              </button>
            )}
            <button type="button" class="btn btn-primary" data-primary onClick={last ? close : () => setIndex(index + 1)}>
              {last ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
