import { useEffect, useState } from 'preact/hooks'
import type { Route } from '../../lib/router.ts'
import { useAppState } from '../../state/AppState.tsx'
import { nextMiniTour } from './next-tour.ts'
import { MAIN_TOUR, MINI_TOURS } from './tour-steps.ts'
import type { TourStep } from './tour-types.ts'
import { TutorialTour, visibleSteps } from './tutorial-tour.tsx'
import type { useTourState } from './use-tour-state.ts'

interface Props {
  tour: ReturnType<typeof useTourState>
  route: Route
  /** Shell sheet currently open (or null). */
  sheet: string | null
  /** Onboarding is showing. */
  onboarding: boolean
}

/** Picks and mounts the main or a mini tour; listens for `pc:tour` replay / reset. */
export function TourHost({ tour, route, sheet, onboarding }: Props) {
  const app = useAppState()
  const [active, setActive] = useState<{ id: string; steps: TourStep[] } | null>(null)
  const { toast } = app
  const { replay, resetTips } = tour

  useEffect(() => {
    const on = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail
      if (detail === 'replay') {
        setActive(null)
        replay()
        location.hash = '#/pay'
      } else if (detail === 'reset') {
        resetTips()
        toast('Tips reset')
      }
    }
    window.addEventListener('pc:tour', on)
    return () => window.removeEventListener('pc:tour', on)
  }, [replay, resetTips, toast])

  const tab = route.name === 'wallet' ? route.tab : null
  const tripsList = route.name === 'trips' && !route.id
  useEffect(() => {
    // busy = onboarding showing, a tour already running, or any sheet open (the guide
    // sheet is the one host that may carry its own tour).
    if (onboarding || active) return
    let id: string | null = null
    if (tour.mainPending) {
      if (sheet !== null) return
      if (route.name !== 'pay') {
        location.hash = '#/pay'
        return
      }
      id = 'main'
    } else {
      const free = sheet === null
      id = nextMiniTour({
        candidates: [
          { id: 'guide', eligible: sheet === 'guide' },
          { id: 'trips', eligible: free && tripsList },
          { id: 'wallet', eligible: free && tab === 'holding' },
          { id: 'history', eligible: free && tab === 'history' },
        ],
        seen: tour.seen,
      })
    }
    if (!id) return
    // Targets must be laid out before the overlay measures them: wait two frames.
    let r2 = 0
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        // Child-owned sheets (new trip, add cash, ...) also block mini tours.
        if (id !== 'guide' && document.querySelector('.sheet-backdrop')) return
        const steps = visibleSteps(id === 'main' ? MAIN_TOUR : MINI_TOURS[id!])
        // A mini tour with nothing visible (e.g. an empty state) is skipped silently.
        if (!steps.some((s) => s.target)) return
        setActive({ id: id!, steps })
      })
    })
    return () => {
      cancelAnimationFrame(r1)
      cancelAnimationFrame(r2)
    }
  }, [onboarding, active, tour.mainPending, tour.seen, route.name, tripsList, tab, sheet])

  if (!active) return null
  const finish = () => {
    if (active.id === 'main') tour.finishMain()
    else tour.markSeen(active.id)
    setActive(null)
  }
  return <TutorialTour key={active.id} steps={active.steps} onFinish={finish} />
}
