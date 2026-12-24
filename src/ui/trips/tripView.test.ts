import { describe, expect, it } from 'vitest'
import type { Payment } from '../../model/types.ts'
import { categoryTotals, chartWeeks, dailyBuckets, formatTripDates, lastDayTotals, sortTripsNewestFirst, spendSummary, sumHomeEq, topCategory, weekLabel } from './tripView.ts'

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
  it('spans month and year boundaries', () => {
    const r = dailyBuckets([], 'SGD', exp, { start: '2026-12-28', end: '2027-01-04' }, 0)
    expect(r.days).toHaveLength(8)
    expect(r.days.map((d) => d.day)).toContain('2027-01-01')
  })
  it('is empty without payments or range', () => {
    expect(dailyBuckets([], 'SGD', exp).days).toEqual([])
  })
})

describe('chartWeeks', () => {
  const at = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d, 12)
  const weeks = (items: Payment[], range: { start?: string; end?: string; today: string }) => chartWeeks(items, 'SGD', exp, range, 0)
  const inRange = (r: ReturnType<typeof chartWeeks>) => r.weeks.flatMap((w) => w.days.filter((d) => d.inRange).map((d) => d.day))

  it('starts a Monday-Sunday week around a Thursday trip start', () => {
    const r = weeks([pay({ at: at(2026, 12, 11) })], { start: '2026-12-10', end: '2026-12-15', today: '2026-12-11' })
    expect(r.weeks.map((w) => w.monday)).toEqual(['2026-12-07', '2026-12-14'])
    expect(r.weeks[0].days.map((d) => d.day)[6]).toBe('2026-12-13')
    expect(r.weeks[0].days[3]).toEqual({ day: '2026-12-10', total: 0, inRange: true })
    expect(r.weeks[0].days[2].inRange).toBe(false)
    expect(r.weeks[1].days[2].inRange).toBe(false)
    expect(r.weeks[0].days[4].total).toBe(1000)
    expect(r.initial).toBe(0)
  })
  it('without dates runs first to last payment, keeping empty weeks', () => {
    const r = weeks([pay({ at: at(2026, 12, 24) }), pay({ at: at(2026, 12, 3) })], { today: '2027-02-01' })
    expect(r.weeks.map((w) => w.monday)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'])
    expect(inRange(r)[0]).toBe('2026-12-03')
    expect(inRange(r).at(-1)).toBe('2026-12-24')
    expect(r.initial).toBe(3)
  })
  it('widens to show a payment before the trip start', () => {
    const r = weeks([pay({ at: at(2026, 12, 1) })], { start: '2026-12-10', end: '2026-12-12', today: '2026-12-11' })
    expect(inRange(r)[0]).toBe('2026-12-01')
    expect(inRange(r).at(-1)).toBe('2026-12-12')
    expect(r.initial).toBe(1)
  })
  it('opens the latest week with spending when the trip ended before today', () => {
    const r = weeks([pay({ at: at(2026, 12, 2) })], { start: '2026-12-01', end: '2026-12-20', today: '2026-12-24' })
    expect(r.weeks).toHaveLength(3)
    expect(r.initial).toBe(0)
  })
  it('spans month and year boundaries', () => {
    const r = weeks([pay({ at: at(2026, 12, 31) }), pay({ at: at(2027, 1, 1) })], { today: '2027-01-01' })
    expect(r.weeks).toHaveLength(1)
    expect(r.weeks[0].days.map((d) => d.day)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })
  it('handles a single payment and counts unrated ones', () => {
    const r = weeks([pay({ at: at(2026, 12, 10) }), pay({ at: at(2026, 12, 10), currency: 'JPY' })], { today: '2026-12-10' })
    expect(inRange(r)).toEqual(['2026-12-10'])
    expect(r.excluded).toBe(1)
    expect(r.initial).toBe(0)
  })
  it('is empty without payments or dates', () => {
    expect(weeks([], { today: '2026-12-10' })).toEqual({ weeks: [], excluded: 0, initial: 0 })
  })
})

describe('weekLabel', () => {
  it('names the span, with the year only when it is not the current one', () => {
    expect(weekLabel('2026-12-21', 2026)).toBe('21 - 27 Dec')
    expect(weekLabel('2026-06-29', 2026)).toBe('29 Jun - 5 Jul')
    expect(weekLabel('2025-12-15', 2026)).toBe('15 - 21 Dec 2025')
    expect(weekLabel('2026-12-28', 2026)).toBe('28 Dec 2026 - 3 Jan 2027')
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
