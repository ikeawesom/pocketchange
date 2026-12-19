import { describe, expect, it } from 'vitest'
import { dayLabel, minorToMajor, shortDay, sortWalletCodes } from './walletView.ts'

const w = (updatedOn?: string) => ({ v: 1 as const, counts: {}, updatedOn })

describe('sortWalletCodes', () => {
  it('pay currency first, then newest, then code', () => {
    const codes = sortWalletCodes(
      { AAA: w('2026-01-01'), BBB: w('2026-03-01'), CCC: w('2026-03-01'), DDD: w('2026-02-01') },
      'DDD',
    )
    expect(codes).toEqual(['DDD', 'BBB', 'CCC', 'AAA'])
  })
  it('works when pay currency is untracked', () => {
    expect(sortWalletCodes({ AAA: w('2026-01-01'), BBB: w('2026-02-01') }, 'THB')).toEqual(['BBB', 'AAA'])
  })
})

describe('dayLabel', () => {
  const now = new Date(2026, 11, 14, 12, 0)
  it('today, yesterday, other', () => {
    expect(dayLabel('2026-12-14', now)).toBe('Today')
    expect(dayLabel('2026-12-13', now)).toBe('Yesterday')
    expect(dayLabel('2026-12-07', now)).toBe('Mon 7 Dec')
    expect(dayLabel('2026-01-02', now)).toBe('Fri 2 Jan')
  })
})

describe('minorToMajor', () => {
  it('formats', () => {
    expect(minorToMajor(0, 2)).toBe('')
    expect(minorToMajor(1000, 0)).toBe('1000')
    expect(minorToMajor(1250, 2)).toBe('12.5')
    expect(minorToMajor(1000, 2)).toBe('10')
    expect(minorToMajor(5, 2)).toBe('0.05')
  })
})

describe('shortDay', () => {
  const now = new Date(2026, 11, 20, 12, 0)
  it('today, yesterday, this year, other year', () => {
    expect(shortDay('2026-12-20', now)).toBe('today')
    expect(shortDay('2026-12-19', now)).toBe('yesterday')
    expect(shortDay('2026-12-14', now)).toBe('14 Dec')
    expect(shortDay('2025-03-02', now)).toBe('2 Mar 2025')
  })
})
