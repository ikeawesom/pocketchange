// Update check for the installed app (ported from HowMuch, without its launch screen): the app always
// opens at once (DECISIONS 2), looks for a new version behind it, and offers a Refresh bar. It never
// reloads by itself, so a half-typed price at the till is never lost.

export const CHECK_MIN_MS = 60_000 // quiet re-check on resume or reconnect, at most once a minute

interface SwReg {
  update(): Promise<unknown>
}
interface SwContainer extends EventTarget {
  controller: unknown
  register(url: string, opts: { scope: string; updateViaCache: 'none' }): Promise<SwReg>
}

export interface UpdaterDeps {
  /** undefined = no service worker (dev, unsupported browser): nothing is registered. */
  sw: SwContainer | undefined
  online(): boolean
  /** The running page's entry script, and the index.html the current worker serves. */
  runningEntry(): string | null
  fetchIndex(): Promise<string>
  now(): number
  reload(): void
  /** visibilitychange target (document) and its current state. */
  visibility: { target: EventTarget; state(): string }
  /** Target of the browser's `online` event (window). */
  network: EventTarget
}

export interface Updater {
  /** True when a newer version is installed than the one on screen. */
  isReady(): boolean
  subscribe(cb: () => void): () => void
  /** Registers the worker and checks. Only the first call does anything. */
  start(): Promise<void>
  refresh(): void
  /** Hides the bar until the next new version or launch. */
  dismiss(): void
}

/** Path of the module entry script in an index.html, or null. */
export function entryScript(html: string): string | null {
  const tag = /<script\b[^>]*\btype="module"[^>]*>/.exec(html)?.[0]
  return (tag && /\bsrc="([^"]+)"/.exec(tag)?.[1]) || null
}

export function createUpdater(deps: UpdaterDeps): Updater {
  const { sw } = deps
  let hasController = !!sw?.controller
  let ready = false
  let started = false
  let lastCheck = -Infinity
  const listeners = new Set<() => void>()

  const setReady = (v: boolean) => {
    if (ready === v) return
    ready = v
    listeners.forEach((l) => l())
  }

  async function check(reg: SwReg) {
    if (!deps.online() || deps.now() - lastCheck < CHECK_MIN_MS) return
    lastCheck = deps.now()
    try {
      await reg.update()
    } catch {
      /* no signal or server trouble: the next resume tries again */
    }
  }

  return {
    isReady: () => ready,
    subscribe(cb) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
    async start() {
      if (started || !sw) return
      started = true
      sw.addEventListener('controllerchange', () => {
        // The first worker claiming a first visit is not an update.
        if (hasController) setReady(true)
        hasController = true
      })
      const controlledAtLaunch = hasController
      let reg: SwReg
      try {
        reg = await sw.register('/sw.js', { scope: '/', updateViaCache: 'none' })
      } catch {
        return
      }
      const recheck = () => {
        if (deps.visibility.state() === 'visible') void check(reg)
      }
      deps.visibility.target.addEventListener('visibilitychange', recheck)
      deps.network.addEventListener('online', recheck)
      if (!controlledAtLaunch) return
      await check(reg)
      // The new worker may have taken over before this script ran, so no event fires: compare what it serves.
      try {
        const running = deps.runningEntry()
        const served = entryScript(await deps.fetchIndex())
        if (running && served && running !== served) setReady(true)
      } catch {
        /* unknown counts as the same */
      }
    },
    refresh: () => deps.reload(),
    dismiss: () => setReady(false),
  }
}

/** The one updater for this page load. */
export const updater: Updater = createUpdater({
  sw:
    import.meta.env.PROD && typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? (navigator.serviceWorker as unknown as SwContainer)
      : undefined,
  online: () => navigator.onLine,
  runningEntry: () => document.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null,
  fetchIndex: async () => (await fetch('/index.html')).text(),
  now: () => Date.now(),
  reload: () => location.reload(),
  visibility: { target: globalThis.document, state: () => document.visibilityState },
  network: globalThis.window,
})
