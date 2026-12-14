import { describe, expect, it } from 'vitest'
import { createTrip, deleteTrip, isTrips, learnCurrency, renameTrip, suggestName, tripTotals } from './trips.ts'
import type { Payment } from '../model/types.ts'

const exp = (c: string) => (c === 'JPY' || c === 'KRW' ? 0 : 2)
const home = { code: 'SGD', minorUnits: 2 }
function pay(id: string, currency: string, price: number, over: Partial<Payment> = {}): Payment {
  return {
    id, at: 1, tripId: 't1', currency, price, pay: price, changeTotal: 0, handOver: [], change: [],
    override: false, rate: null, ...over,
  }
}

describe('trip crud', () => {
  it('creates with validation', () => {
    const t = createTrip([], { name: '  Japan  ', start: '2026-01-01', end: '2026-01-10' }, 5, 'a')
    expect(t).toEqual([{ id: 'a', name: 'Japan', start: '2026-01-01', end: '2026-01-10', currencies: [], createdAt: 5 }])
    expect(createTrip(t, { name: 'B' }, 6, 'b')).toHaveLength(2)
    expect(() => createTrip([], { name: '   ' }, 1, 'x')).toThrow()
    expect(() => createTrip([], { name: 'x'.repeat(41) }, 1, 'x')).toThrow()
    expect(() => createTrip([], { name: 'A', start: '2026-02-01', end: '2026-01-01' }, 1, 'x')).toThrow()
    expect(() => createTrip([], { name: 'A', start: 'nope' }, 1, 'x')).toThrow()
  })
  it('renames and clears dates', () => {
    const t = createTrip([], { name: 'A', start: '2026-01-01' }, 1, 'a')
    expect(renameTrip(t, 'a', { name: 'B' })[0]).toMatchObject({ name: 'B', start: '2026-01-01' })
    expect(renameTrip(t, 'a', { start: undefined })[0].start).toBeUndefined()
    expect(() => renameTrip(t, 'a', { end: '2025-01-01' })).toThrow()
  })
  it('delete relabels payments to no trip', () => {
    const t = createTrip(createTrip([], { name: 'A' }, 1, 'a'), { name: 'B' }, 2, 'b')
    const r = deleteTrip(t, [pay('1', 'THB', 5, { tripId: 'a' }), pay('2', 'THB', 5, { tripId: 'b' })], 'a')
    expect(r.trips.map((x) => x.id)).toEqual(['b'])
    expect(r.history.map((p) => p.tripId)).toEqual([null, 'b'])
  })
  it('learns currencies once, no-op for null', () => {
    let t = createTrip([], { name: 'A' }, 1, 'a')
    t = learnCurrency(learnCurrency(learnCurrency(t, 'a', 'THB'), 'a', 'JPY'), 'a', 'THB')
    expect(t[0].currencies).toEqual(['THB', 'JPY'])
    expect(learnCurrency(t, null, 'USD')).toBe(t)
  })
  it('suggests a name', () => {
    expect(suggestName('THB', new Date(2026, 11, 14))).toBe('Thailand Dec 2026')
    expect(suggestName('EUR', new Date(2026, 0, 1))).toBe('Europe Jan 2026')
    expect(suggestName('Peru', new Date(2026, 5, 1))).toBe('Peru Jun 2026')
  })
  it('guards', () => {
    expect(isTrips(createTrip([], { name: 'A' }, 1, 'a'))).toBe(true)
    expect(isTrips([{ id: 'a' }])).toBe(false)
    expect(isTrips('x')).toBe(false)
  })
})

describe('tripTotals', () => {
  const rate = (perHome: number, h = 'SGD') => ({ home: h, perHome, asOf: 1 })
  it('mixed currencies with rates', () => {
    const h = [
      pay('1', 'THB', 25000, { rate: rate(25) }), // 250 THB / 25 = 10.00 SGD
      pay('2', 'THB', 5000, { rate: rate(25) }), // 2.00 SGD
      pay('3', 'JPY', 1100, { rate: rate(110) }), // 10.00 SGD
    ]
    expect(tripTotals(h, { kind: 'all' }, exp, home)).toEqual([
      { currency: 'THB', spent: 30000, count: 2, homeEq: 1200 },
      { currency: 'JPY', spent: 1100, count: 1, homeEq: 1000 },
    ])
  })
  it('home-currency payments count 1:1', () => {
    expect(tripTotals([pay('1', 'SGD', 450)], { kind: 'all' }, exp, home)).toEqual([
      { currency: 'SGD', spent: 450, count: 1, homeEq: 450 },
    ])
  })
  it('null for a missing or foreign-home rate', () => {
    const h = [pay('1', 'THB', 100, { rate: rate(25) }), pay('2', 'THB', 100)]
    expect(tripTotals(h, { kind: 'all' }, exp, home)[0].homeEq).toBeNull()
    expect(tripTotals([pay('1', 'THB', 100, { rate: rate(25, 'USD') })], { kind: 'all' }, exp, home)[0].homeEq).toBeNull()
  })
  it('respects the filter', () => {
    const h = [pay('1', 'THB', 100, { tripId: 'x' }), pay('2', 'THB', 200, { tripId: null })]
    expect(tripTotals(h, { kind: 'trip', id: 'x' }, exp, home)[0].spent).toBe(100)
    expect(tripTotals(h, { kind: 'none' }, exp, home)[0].spent).toBe(200)
    expect(tripTotals(h, { kind: 'trip', id: 'nope' }, exp, home)).toEqual([])
  })
})
