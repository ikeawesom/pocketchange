import { describe, expect, it } from 'vitest'
import {
  ageLabel,
  fetchRates,
  isOverrides,
  isRatesCache,
  isStale,
  parseApiResponse,
  rateFor,
  STALE_MS,
  toHome,
  type RatesCache,
} from './rates'

const NOW = 1_800_000_000_000
const good = {
  result: 'success',
  base_code: 'SGD',
  time_last_update_unix: 1_799_990_000,
  rates: { SGD: 1, THB: 25, JPY: 115 },
}
const cache = (over: Partial<RatesCache> = {}): RatesCache => ({
  v: 1,
  base: 'SGD',
  fetchedAt: NOW,
  providerUpdatedAt: NOW,
  rates: { THB: 25, JPY: 115 },
  ...over,
})

describe('parseApiResponse', () => {
  it('parses the happy path', () => {
    const c = parseApiResponse(good, 'SGD', NOW)
    expect(c).toEqual({
      v: 1,
      base: 'SGD',
      fetchedAt: NOW,
      providerUpdatedAt: 1_799_990_000_000,
      rates: { SGD: 1, THB: 25, JPY: 115 },
    })
  })
  it('drops bad entries', () => {
    const c = parseApiResponse({ ...good, rates: { THB: 25, XXX: 0, YYY: -1, ZZZ: NaN, AAA: 'x' } }, 'SGD', NOW)
    expect(c?.rates).toEqual({ THB: 25 })
  })
  it('rejects bad input', () => {
    expect(parseApiResponse(null, 'SGD', NOW)).toBeNull()
    expect(parseApiResponse({ ...good, result: 'error' }, 'SGD', NOW)).toBeNull()
    expect(parseApiResponse({ ...good, base_code: 'USD' }, 'SGD', NOW)).toBeNull()
    expect(parseApiResponse({ ...good, rates: null }, 'SGD', NOW)).toBeNull()
    expect(parseApiResponse({ ...good, rates: {} }, 'SGD', NOW)).toBeNull()
  })
})

describe('guards', () => {
  it('isRatesCache', () => {
    expect(isRatesCache(cache())).toBe(true)
    expect(isRatesCache(cache({ rates: { THB: 0 } }))).toBe(false)
    expect(isRatesCache({ ...cache(), v: 2 })).toBe(false)
    expect(isRatesCache(null)).toBe(false)
  })
  it('isOverrides', () => {
    expect(isOverrides({ THB: 25 })).toBe(true)
    expect(isOverrides({ thb: 25 })).toBe(false)
    expect(isOverrides({ THB: -1 })).toBe(false)
  })
})

describe('isStale', () => {
  it('null and base mismatch are stale', () => {
    expect(isStale(null, 'SGD', NOW)).toBe(true)
    expect(isStale(cache({ base: 'USD' }), 'SGD', NOW)).toBe(true)
  })
  it('24h boundary', () => {
    expect(isStale(cache({ fetchedAt: NOW - STALE_MS }), 'SGD', NOW)).toBe(false)
    expect(isStale(cache({ fetchedAt: NOW - STALE_MS - 1 }), 'SGD', NOW)).toBe(true)
  })
})

describe('fetchRates', () => {
  const fake = (res: Partial<Response>, calls: unknown[][] = []) =>
    ((...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve(res as Response)
    }) as unknown as typeof fetch
  it('fetches the exact URL', async () => {
    const calls: unknown[][] = []
    const c = await fetchRates('SGD', NOW, fake({ ok: true, json: async () => good }, calls))
    expect(calls[0][0]).toBe('https://open.er-api.com/v6/latest/SGD')
    expect(calls[0][1]).toEqual({ cache: 'no-store' })
    expect(c.rates.THB).toBe(25)
  })
  it('throws on non-ok', async () => {
    await expect(fetchRates('SGD', NOW, fake({ ok: false, status: 500 }))).rejects.toThrow(/^rates:/)
  })
  it('throws on bad json / shape', async () => {
    await expect(
      fetchRates('SGD', NOW, fake({ ok: true, json: async () => { throw new Error('x') } })),
    ).rejects.toThrow(/^rates:/)
    await expect(fetchRates('SGD', NOW, fake({ ok: true, json: async () => ({}) }))).rejects.toThrow(/^rates:/)
  })
})

describe('rateFor', () => {
  const c = cache()
  it('same wins', () => {
    expect(rateFor('SGD', 'SGD', c, { SGD: 3 })).toEqual({ rate: 1, source: 'same' })
  })
  it('manual beats live', () => {
    expect(rateFor('THB', 'SGD', c, { THB: 30 })).toEqual({ rate: 30, source: 'manual' })
  })
  it('live', () => {
    expect(rateFor('THB', 'SGD', c, {})).toEqual({ rate: 25, source: 'live' })
  })
  it('none on base mismatch, missing code or null cache', () => {
    expect(rateFor('THB', 'USD', c, {}).source).toBe('none')
    expect(rateFor('KRW', 'SGD', c, {}).source).toBe('none')
    const r = rateFor('THB', 'SGD', null, {})
    expect(r.source).toBe('none')
    expect(Number.isNaN(r.rate)).toBe(true)
  })
})

describe('toHome', () => {
  it('THB -> SGD (2,2): 100.00 THB at 25 = 4.00 SGD', () => {
    expect(toHome(10000, 2, 25, 2)).toBe(400)
  })
  it('JPY -> SGD (0,2): 1000 JPY at 100 = 10.00 SGD', () => {
    expect(toHome(1000, 0, 100, 2)).toBe(1000)
  })
  it('SGD -> JPY (2,0): 10.00 SGD at 0.01 = 1000 JPY', () => {
    expect(toHome(1000, 2, 0.01, 0)).toBe(1000)
  })
  it('rounds to integer', () => {
    expect(toHome(1000, 2, 3, 2)).toBe(333)
  })
  it('null for bad rate', () => {
    expect(toHome(100, 2, NaN, 2)).toBeNull()
    expect(toHome(100, 2, 0, 2)).toBeNull()
    expect(toHome(100, 2, -1, 2)).toBeNull()
  })
})

describe('ageLabel', () => {
  it('boundaries', () => {
    expect(ageLabel(59_999)).toBe('just now')
    expect(ageLabel(60_000)).toBe('1 min ago')
    expect(ageLabel(59 * 60_000)).toBe('59 min ago')
    expect(ageLabel(60 * 60_000)).toBe('1 h ago')
    expect(ageLabel(47 * 3_600_000)).toBe('47 h ago')
    expect(ageLabel(48 * 3_600_000)).toBe('2 days ago')
  })
})
