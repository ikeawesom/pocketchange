import { prefersReducedMotion } from './motion.ts'

/** Mirrors `--t-sheet` and the toast leave duration in index.css. */
export const SHEET_EXIT_MS = 280
export const TOAST_EXIT_MS = 180
export const DIALOG_EXIT_MS = 160

/** Runs `onStart` now (apply the leave state), then `done` after `ms` (immediately when `ms` <= 0). Returns a cancel. */
export function runExit(onStart: () => void, ms: number, done: () => void): () => void {
  onStart()
  if (ms <= 0) {
    done()
    return () => {}
  }
  const t = setTimeout(done, ms)
  return () => clearTimeout(t)
}

/** Sheet close request: animate out, then `after ?? onClose`. Repeat calls while closing are ignored. */
export function createSheetCloser(getOnClose: () => () => void, setClosing: () => void, ms: () => number = () => (prefersReducedMotion() ? 0 : SHEET_EXIT_MS)) {
  let closing = false
  let cancel = () => {}
  return {
    request(after?: () => void) {
      if (closing) return
      closing = true
      cancel = runExit(setClosing, ms(), () => (after ?? getOnClose())())
    },
    dispose: () => cancel(),
  }
}
