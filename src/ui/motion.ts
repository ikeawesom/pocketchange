export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

type VtDoc = Document & { startViewTransition?: (cb: () => void | Promise<void>) => unknown }

/** Resolves after Preact has flushed its async render, so the new snapshot shows the new page. */
export const afterRender = () => new Promise<void>((r) => setTimeout(r, 0))

/** Run a state update inside a View Transition when supported and allowed; the new snapshot waits for the render. */
export function withViewTransition(update: () => void): void {
  const doc = document as VtDoc
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update()
    return
  }
  doc.startViewTransition(async () => {
    update()
    await afterRender()
  })
}
