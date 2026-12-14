export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Run a DOM-updating callback inside a View Transition when supported and allowed. */
export function withViewTransition(update: () => void, dir?: 'fwd' | 'back'): void {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update()
    return
  }
  const root = document.documentElement
  if (dir) root.dataset.dir = dir
  const t = doc.startViewTransition(update)
  t.finished.finally(() => delete root.dataset.dir)
}
