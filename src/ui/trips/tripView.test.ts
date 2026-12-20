import { describe, expect, it } from 'vitest'
import type { Payment } from '../../model/types.ts'
import { categoryTotals, dailyBuckets, formatTripDates, lastDayTotals, sortTripsNewestFirst, spendSummary, sumHomeEq, topCategory } from './tripView.ts'

describe('formatTripDates', () => {
  it('formats ranges', () => {
    expect(formatTripDates('2026-12-12', '2026-12-20')).toBe('12-20 Dec 2026')
    expect(formatTripDates('2026-12-12', '2026-12-12')).toBe('12 Dec 2026')
    expect(formatTripDates('2026-11-28', '2026-12-03')).toBe('28 Nov - 3 Dec 2026')
    expect(formatTripDates('2026-12-28', '2027-01-03')).toBe('28 Dec 2026 - 3 Jan 2027')
    expect(formatTripDates('2026-12-12')).toBe('From 12 Dec 2026')
    expect(formatTripDates(undefined, '2026-12-20')).toBe('Until 20 Dec 2026')
    expect(formatTripDates()).toBe('')
  })
})

describe('helpers', () => {
  it('sorts newest first', () => {
    const t = (id: string, createdAt: number) => ({ id, name: id, currencies: [], createdAt })
    expect(sortTripsNewestFirst([t('a', 1), t('b', 3), t('c', 2)]).map((x) => x.id)).toEqual(['b', 'c', 'a'])
  })
  it('sums home equivalents, null if any missing', () => {
    expect(sumHomeEq([{ currency: 'A', spent: 1, count: 1, homeEq: 5 }, { currency: 'B', spent: 1, count: 1, homeEq: 7 }])).toBe(12)
    expect(sumHomeEq([{ currency: 'A', spent: 1, count: 1, homeEq: 5 }, { currency: 'B', spent: 1, count: 1, homeEq: null }])).toBeNull()
  })
})

const exp = (c: string) => (c === 'JPY' ? 0 : 2)
const pay = (o: Partial<Payment>): Payment => ({
  id: 'x', at: Date.UTC(2026, 11, 10, 12), tripId: null, currency: 'SGD', price: 1000, pay: 1000, changeTotal: 0,
  handOver: [], change: [], override: false, rate: null, ...o,
})

describe('dailyBuckets', () => {
  it('fills empty days and flags unrated payments', () => {
    const items = [
      pay({ at: Date.UTC(2026, 11, 10, 12), price: 500 }),
      pay({ at: Date.UTC(2026, 11, 12, 12), price: 700 }),
      pay({ at: Date.UTC(2026, 11, 12, 13), currency: 'JPY', price: 300 }),
    ]
    const r = dailyBuckets(items, 'SGD', exp, {}, 0)
    expect(r.days).toEqual([
      { day: '2026-12-10', total: 500 },
      { day: '2026-12-11', total: 0 },
      { day: '2026-12-12', total: 700 },
    ])
    expect(r.excluded).toBe(1)
  })
  it('converts at the stored rate and widens to trip dates', () => {
    const rate = { home: 'SGD', perHome: 100, asOf: 0 }
    const r = dailyBuckets([pay({ currency: 'JPY', price: 1000, rate })], 'SGD', exp, { start: '2026-12-09', end: '2026-12-11' }, 0)
    expect(r.days.map((d) => d.day)).toEqual(['2026-12-09', '2026-12-10', '2026-12-11'])
    expect(r.days[1].total).toBe(1000)
  })
  it('pads one payment day to 7 slots ending that day', () => {
    const r = dailyBuckets([pay({ at: Date.UTC(2026, 11, 10, 12) })], 'SGD', exp, { minDays: 7 }, 0)
    expect(r.days).toHaveLength(7)
    expect(r.days[0].day).toBe('2026-12-04')
    expect(r.days[6]).toEqual({ day: '2026-12-10', total: 1000 })
  })
  it('pads forward when the trip start blocks padding backwards', () => {
    const r = dailyBuckets([pay({ at: Date.UTC(2026, 11, 10, 12) })], 'SGD', exp, { start: '2026-12-08', minDays: 7 }, 0)
    expect(r.days.map((d) => d.day)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'])
  })
  it('leaves a range of 7+ days unchanged and spans month boundaries', () => {
    const r = dailyBuckets([], 'SGD', exp, { start: '2026-12-28', end: '2027-01-04', minDays: 7 }, 0)
    expect(r.days).toHaveLength(8)
    expect(r.days.map((d) => d.day)).toContain('2027-01-01')
    const p = dailyBuckets([pay({ at: Date.UTC(2027, 0, 2, 12) })], 'SGD', exp, { minDays: 7 }, 0)
    expect(p.days.map((d) => d.day)).toContain('2026-12-31')
  })
  it('is empty without payments or range', () => {
    expect(dailyBuckets([], 'SGD', exp).days).toEqual([])
  })
})

describe('categoryTotals', () => {
  it('treats legacy no-category as other, sorts, excludes unrated', () => {
    const items = [
      pay({ price: 300 }),
      pay({ price: 900, category: 'food' }),
      pay({ price: 100, category: 'other' }),
      pay({ price: 5, currency: 'JPY' }),
    ]
    const r = categoryTotals(items, 'SGD', exp)
    expect(r.rows).toEqual([
      { category: 'food', total: 900, share: 69 },
      { category: 'other', total: 400, share: 31 },
    ])
    expect(r.total).toBe(1300)
    expect(r.excluded).toBe(1)
  })
})

describe('hero helpers', () => {
  const items = [
    pay({ at: Date.UTC(2026, 11, 10, 12), price: 500, category: 'food' }),
    pay({ at: Date.UTC(2026, 11, 12, 12), price: 700 }),
    pay({ price: 5, currency: 'JPY' }),
  ]
  it('lastDayTotals pads to n and keeps the latest days', () => {
    expect(lastDayTotals(items, 'SGD', exp, {}, 7, 0)).toEqual([0, 0, 0, 0, 500, 0, 700])
    expect(lastDayTotals(items, 'SGD', exp, {}, 2, 0)).toEqual([0, 700])
    expect(lastDayTotals([], 'SGD', exp, {}, 3, 0)).toEqual([0, 0, 0])
  })
  it('topCategory returns the largest or null', () => {
    expect(topCategory(items, 'SGD', exp)).toEqual({ category: 'other', total: 700, share: 58 })
    expect(topCategory([], 'SGD', exp)).toBeNull()
  })
  it('spendSummary sums and flags unrated', () => {
    expect(spendSummary(items, 'SGD', exp)).toEqual({ total: 1200, partial: true, count: 3 })
    expect(spendSummary([], 'SGD', exp)).toEqual({ total: 0, partial: false, count: 0 })
  })
})
