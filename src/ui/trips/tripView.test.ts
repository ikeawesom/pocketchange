import { describe, expect, it } from 'vitest'
import { formatTripDates, sortTripsNewestFirst, sumHomeEq } from './tripView.ts'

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
