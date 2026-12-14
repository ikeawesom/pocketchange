import { describe, expect, it } from 'vitest'
import { parseRoute, routeToHash, type Route } from './router.ts'

describe('router', () => {
  it('defaults to pay', () => {
    expect(parseRoute('')).toEqual({ name: 'pay' })
    expect(parseRoute('#/nonsense')).toEqual({ name: 'pay' })
  })
  it('parses every route', () => {
    expect(parseRoute('#/trips')).toEqual({ name: 'trips' })
    expect(parseRoute('#/trips/abc')).toEqual({ name: 'trips', id: 'abc' })
    expect(parseRoute('#/wallet/history')).toEqual({ name: 'wallet', tab: 'history' })
    expect(parseRoute('#/wallet')).toEqual({ name: 'wallet', tab: 'holding' })
    expect(parseRoute('#/settings/data')).toEqual({ name: 'settings', section: 'data' })
  })
  it('round-trips', () => {
    const routes: Route[] = [
      { name: 'pay' },
      { name: 'trips' },
      { name: 'trips', id: 'a b' },
      { name: 'wallet', tab: 'holding' },
      { name: 'wallet', tab: 'history' },
      { name: 'settings' },
      { name: 'settings', section: 'appearance' },
    ]
    for (const r of routes) expect(parseRoute(routeToHash(r))).toEqual(r)
  })
})
