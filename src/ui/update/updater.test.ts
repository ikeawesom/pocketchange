import { describe, expect, it, vi } from 'vitest'
import { CHECK_MIN_MS, createUpdater, entryScript } from './updater.ts'

function setup(o: { controller?: boolean; online?: boolean; served?: string | Error; update?: () => Promise<unknown>; register?: Error } = {}) {
  let now = 1_800_000_000_000
  const env = { online: o.online ?? true, visible: 'visible' }
  const reg = { update: vi.fn(o.update ?? (() => Promise.resolve())) }
  const sw = Object.assign(new EventTarget(), {
    controller: o.controller === false ? null : {},
    register: vi.fn(async () => {
      if (o.register) throw o.register
      return reg
    }),
  })
  const visibility = new EventTarget()
  const network = new EventTarget()
  const reload = vi.fn()
  const u = createUpdater({
    sw,
    online: () => env.online,
    runningEntry: () => '/assets/index-a.js',
    fetchIndex: async () => {
      if (o.served instanceof Error) throw o.served
      return `<script type="module" crossorigin src="${o.served ?? '/assets/index-a.js'}"></script>`
    },
    now: () => now,
    reload,
    visibility: { target: visibility, state: () => env.visible },
    network,
  })
  return {
    u, sw, reg, env, reload,
    tick: (ms: number) => { now += ms },
    taken: () => sw.dispatchEvent(new Event('controllerchange')),
    resume: () => visibility.dispatchEvent(new Event('visibilitychange')),
    reconnect: () => network.dispatchEvent(new Event('online')),
  }
}

describe('launch check', () => {
  it('registers once, bypassing the HTTP cache, and checks for a new version', async () => {
    const t = setup()
    await Promise.all([t.u.start(), t.u.start()])
    expect(t.sw.register).toHaveBeenCalledTimes(1)
    expect(t.sw.register).toHaveBeenCalledWith('/sw.js', { scope: '/', updateViaCache: 'none' })
    expect(t.reg.update).toHaveBeenCalledTimes(1)
    expect(t.u.isReady()).toBe(false)
  })
  it('offers the bar when a new version takes over, and never reloads by itself', async () => {
    const t = setup()
    const heard = vi.fn()
    t.u.subscribe(heard)
    await t.u.start()
    t.taken()
    expect(t.u.isReady()).toBe(true)
    expect(heard).toHaveBeenCalledTimes(1)
    expect(t.reload).not.toHaveBeenCalled()
    t.u.refresh()
    expect(t.reload).toHaveBeenCalledTimes(1)
  })
  it('spots an old page that is already under a new worker', async () => {
    const t = setup({ served: '/assets/index-b.js' })
    await t.u.start()
    expect(t.u.isReady()).toBe(true)
    expect(t.reload).not.toHaveBeenCalled()
  })
  it('a first visit is not an update, but a later one is', async () => {
    const t = setup({ controller: false })
    await t.u.start()
    expect(t.reg.update).not.toHaveBeenCalled()
    t.taken()
    expect(t.u.isReady()).toBe(false)
    t.taken()
    expect(t.u.isReady()).toBe(true)
  })
})

describe('failures stay quiet', () => {
  it.each([
    ['register fails', { register: new Error('x') }],
    ['update fails', { update: () => Promise.reject(new TypeError('offline')) }],
    ['index cannot be read', { served: new Error('x') }],
  ])('%s', async (_n, o) => {
    const t = setup(o)
    await expect(t.u.start()).resolves.toBeUndefined()
    expect(t.u.isReady()).toBe(false)
  })
  it('does nothing without a service worker', async () => {
    const u = createUpdater({ sw: undefined } as never)
    await u.start()
    expect(u.isReady()).toBe(false)
  })
})

describe('resume and reconnect', () => {
  it('re-checks at most once a minute, and only when visible', async () => {
    const t = setup()
    await t.u.start()
    t.resume()
    expect(t.reg.update).toHaveBeenCalledTimes(1)
    t.tick(CHECK_MIN_MS)
    t.env.visible = 'hidden'
    t.resume()
    expect(t.reg.update).toHaveBeenCalledTimes(1)
    t.env.visible = 'visible'
    t.resume()
    t.resume()
    expect(t.reg.update).toHaveBeenCalledTimes(2)
  })
  it('launched offline: checks as soon as the signal is back', async () => {
    const t = setup({ online: false })
    await t.u.start()
    expect(t.reg.update).not.toHaveBeenCalled()
    t.env.online = true
    t.reconnect()
    expect(t.reg.update).toHaveBeenCalledTimes(1)
  })
})

describe('dismiss', () => {
  it('hides the bar until the next new version', async () => {
    const t = setup()
    await t.u.start()
    t.taken()
    t.u.dismiss()
    expect(t.u.isReady()).toBe(false)
    t.taken()
    expect(t.u.isReady()).toBe(true)
  })
})

describe('entryScript', () => {
  it('finds the module entry whatever the attribute order', () => {
    expect(entryScript('<script type="module" crossorigin src="/assets/a.js"></script>')).toBe('/assets/a.js')
    expect(entryScript('<script src="/b.js" type="module"></script>')).toBe('/b.js')
    expect(entryScript('<script src="/registerSW.js"></script>')).toBeNull()
  })
})
