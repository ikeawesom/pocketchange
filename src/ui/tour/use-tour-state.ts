// Tour state is DEVICE-LOCAL UI state under storage name `tour`. It is deliberately NOT in
// backups; restoring a backup must not re-show (or hide) tours. Clear all data removes it.

import { useCallback, useMemo, useRef, useState } from 'preact/hooks'
import { PREFIX, readJSON, writeJSON } from '../../lib/storage.ts'
import type { TourState } from './tour-types.ts'

const KEY = 'tour'
const EMPTY: string[] = []

function isTourState(v: unknown): v is TourState {
  if (typeof v !== 'object' || v === null) return false
  const o = v as Record<string, unknown>
  return typeof o.mainPending === 'boolean' && Array.isArray(o.seen) && o.seen.every((x) => typeof x === 'string')
}

/** Removes every `tip.*` storage name (one-off hints). */
function clearTips(): void {
  try {
    const drop: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(PREFIX + 'tip.')) drop.push(k)
    }
    for (const k of drop) localStorage.removeItem(k)
  } catch {
    /* storage blocked - ignore */
  }
}

/**
 * Absent state = main tour does not auto-show (existing users are never interrupted);
 * `startMain()` is called when onboarding finishes. `replay()` shows the main tour for this
 * session only (a saved flag would restart it on reload) and clears `seen`.
 */
export function useTourState() {
  const [mainPending, setMainPending] = useState(() => readJSON<TourState>(KEY, isTourState, { mainPending: false, seen: [] }).mainPending)
  const [seen, setSeen] = useState<string[]>(() => {
    const s = readJSON<TourState>(KEY, isTourState, { mainPending: false, seen: [] }).seen
    return s.length ? s : EMPTY
  })
  // What is actually persisted (replay's mainPending is session-only, so it is not mirrored).
  const saved = useRef<TourState>(readJSON<TourState>(KEY, isTourState, { mainPending: false, seen: [] }))

  const save = (next: TourState) => {
    saved.current = next
    writeJSON(KEY, next)
  }

  const startMain = useCallback(() => {
    setMainPending(true)
    save({ ...saved.current, mainPending: true })
  }, [])

  const finishMain = useCallback(() => {
    setMainPending(false)
    save({ ...saved.current, mainPending: false })
  }, [])

  const markSeen = useCallback((id: string) => {
    setSeen((prev) => (prev.includes(id) ? prev : [...prev, id]))
    if (saved.current.seen.includes(id)) return
    save({ ...saved.current, seen: [...saved.current.seen, id] })
  }, [])

  const replay = useCallback(() => {
    setSeen(EMPTY)
    setMainPending(true)
    if (saved.current.seen.length > 0) save({ ...saved.current, seen: [] })
  }, [])

  const resetTips = useCallback(() => {
    clearTips()
    setSeen(EMPTY)
    if (saved.current.seen.length > 0) save({ ...saved.current, seen: [] })
  }, [])

  return useMemo(
    () => ({ mainPending, seen, startMain, finishMain, markSeen, replay, resetTips }),
    [mainPending, seen, startMain, finishMain, markSeen, replay, resetTips],
  )
}
