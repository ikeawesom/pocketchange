import { describe, expect, it } from 'vitest'
import { ALL_CURRENCIES } from '../data/index.ts'
import type { Wallet } from '../engine/types.ts'
import {
  addToWallet,
  defaultLowThreshold,
  emptyWallet,
  isLow,
  isoDay,
  itemsTotal,
  parseMajor,
  pay,
  pieceCounts,
  proposeOpening,
  sanitizeWallet,
  setCount,
  total,
} from './wallet.ts'

const cur = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)!
const THB = cur('THB')
const SGD = cur('SGD')
const JPY = cur('JPY')
const IDR = cur('IDR')
const DAY = '2026-12-14'

describe('sanitizeWallet', () => {
  it('rejects bad shapes', () => {
    for (const bad of [null, undefined, 5, 'x', [], {}, { v: 2, counts: {} }, { v: 1 }, { v: 1, counts: [] }, { v: 1, counts: null }]) {
      expect(sanitizeWallet(bad, THB)).toBeNull()
    }
  })
  it('drops foreign keys and cleans counts', () => {
    const w = sanitizeWallet(
      { v: 1, counts: { '100000': 2.9, '99999': 5, '2000': -3, '500': '4', '100': NaN, '50': Infinity, '1000': 0 }, updatedOn: '2026-01-02' },
      THB,
    )
    expect(w).toEqual({ v: 1, counts: { '100000': 2 }, updatedOn: '2026-01-02' })
  })
  it('keeps no updatedOn when malformed', () => {
    expect(sanitizeWallet({ v: 1, counts: {}, updatedOn: 'yesterday' }, JPY)).toEqual({ v: 1, counts: {} })
  })
  it('works for JPY keys', () => {
    expect(sanitizeWallet({ v: 1, counts: { '1000': 3, '100000': 1 } }, JPY)).toEqual({ v: 1, counts: { '1000': 3 } })
  })
})

describe('setCount', () => {
  it('does not mutate and clamps', () => {
    const w = emptyWallet(DAY)
    const a = setCount(w, 100000, 3)
    expect(w.counts).toEqual({})
    expect(a.counts).toEqual({ '100000': 3 })
    expect(setCount(a, 100000, 99999).counts['100000']).toBe(9999)
    expect(setCount(a, 100000, -4).counts).toEqual({})
    expect(setCount(a, 100000, 2.7).counts['100000']).toBe(2)
    expect(setCount(a, 100000, 0).counts).toEqual({})
    expect(a.counts).toEqual({ '100000': 3 })
  })
})

describe('total and pieceCounts', () => {
  const big = THB.denominations.find((d) => d.type === 'note')!
  const coin = THB.denominations.find((d) => d.type === 'coin')!
  const w: Wallet = { v: 1, counts: { [big.value]: 2, [coin.value]: 3 } }
  it('totals', () => {
    expect(total(w, THB)).toBe(2 * big.value + 3 * coin.value)
    expect(total(null, THB)).toBe(0)
  })
  it('counts pieces', () => {
    expect(pieceCounts(w, THB)).toEqual({ notes: 2, coins: 3 })
    expect(pieceCounts(null, THB)).toEqual({ notes: 0, coins: 0 })
  })
})

describe('defaultLowThreshold / isLow', () => {
  it('is the largest note', () => {
    expect(defaultLowThreshold(THB)).toBe(100000)
    expect(defaultLowThreshold(SGD)).toBe(Math.max(...SGD.denominations.filter((d) => d.type === 'note').map((d) => d.value)))
    expect(defaultLowThreshold(JPY)).toBe(10000)
  })
  it('isLow', () => {
    expect(isLow(null, THB, 100000)).toBe(false)
    expect(isLow(emptyWallet(DAY), THB, 100000)).toBe(true)
    expect(isLow({ v: 1, counts: { '100000': 1 } }, THB, 100000)).toBe(false)
    expect(isLow({ v: 1, counts: { '50000': 1 } }, THB, 100000)).toBe(true)
  })
})

describe('proposeOpening', () => {
  it('SGD to THB: notes only, within budget', () => {
    const rate = 25.5
    const w = proposeOpening(200, rate, THB, DAY)
    expect(w.v).toBe(1)
    expect(w.updatedOn).toBe(DAY)
    expect(Object.keys(w.counts).length).toBeGreaterThan(0)
    const noteVals = new Set(THB.denominations.filter((d) => d.type === 'note').map((d) => String(d.value)))
    for (const k of Object.keys(w.counts)) expect(noteVals.has(k)).toBe(true)
    expect(total(w, THB)).toBeLessThanOrEqual(Math.floor(200 * rate * 100))
    expect(pieceCounts(w, THB).coins).toBe(0)
  })
  it('empty for invalid input', () => {
    expect(proposeOpening(0, 25, THB, DAY).counts).toEqual({})
    expect(proposeOpening(100, 0, THB, DAY).counts).toEqual({})
    expect(proposeOpening(NaN, 25, THB, DAY).counts).toEqual({})
  })
})

describe('pay', () => {
  const w: Wallet = { v: 1, counts: { '100000': 2, '2000': 1 }, updatedOn: '2026-01-01' }
  it('applies hand-over and unbounded change, no drift', () => {
    const r = pay(w, [{ value: 100000, count: 1 }], [{ value: 2000, count: 40 }, { value: 500, count: 1 }], DAY)
    expect(r.drift).toBe(false)
    expect(r.wallet.counts['100000']).toBe(1)
    expect(r.wallet.counts['2000']).toBe(41)
    expect(r.wallet.counts['500']).toBe(1)
    expect(r.wallet.updatedOn).toBe(DAY)
    expect(w.counts['100000']).toBe(2)
  })
  it('flags drift when hand-over exceeds holdings', () => {
    const r = pay(w, [{ value: 100000, count: 3 }], [], DAY)
    expect(r.drift).toBe(true)
    expect(r.wallet.counts['100000']).toBe(0)
  })
})

describe('itemsTotal', () => {
  it('sums', () => {
    expect(itemsTotal([{ value: 500, count: 2 }, { value: 25, count: 3 }])).toBe(1075)
    expect(itemsTotal([])).toBe(0)
  })
})

describe('parseMajor', () => {
  it('THB (2 digits)', () => {
    expect(parseMajor('12', 2)).toBe(1200)
    expect(parseMajor('12.5', 2)).toBe(1250)
    expect(parseMajor('12.50', 2)).toBe(1250)
    expect(parseMajor('0.05', 2)).toBe(5)
    expect(parseMajor('1.005', 2)).toBeNull()
    expect(parseMajor('19.99', 2)).toBe(1999)
  })
  it('JPY / IDR (0 digits)', () => {
    expect(parseMajor('500', 0)).toBe(500)
    expect(parseMajor('500.5', 0)).toBeNull()
    expect(parseMajor('500.', 0)).toBeNull()
    expect(parseMajor('15000', IDR.minorUnits)).toBe(15000)
    expect(parseMajor('1', JPY.minorUnits)).toBe(1)
  })
  it('invalid input', () => {
    for (const bad of ['', ' ', '-1', '-0.5', 'abc', '1,5', '1e3', '.5', '1.2.3', '+3']) {
      expect(parseMajor(bad, 2)).toBeNull()
    }
    expect(parseMajor('99999999999999999999', 2)).toBeNull()
  })
  it('trims whitespace', () => {
    expect(parseMajor(' 7.25 ', 2)).toBe(725)
  })
})

describe('isoDay', () => {
  it('formats local date', () => {
    expect(isoDay(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(isoDay(new Date(2026, 11, 14))).toBe('2026-12-14')
  })
})

describe('addToWallet', () => {
  const base: Wallet = { v: 1, counts: { '100': 2, '50': 1 }, updatedOn: '2026-01-01' }
  it('sums counts per denomination and stamps today', () => {
    const r = addToWallet(base, { v: 1, counts: { '100': 3 }, updatedOn: '2026-02-02' }, '2026-03-03')
    expect(r.counts).toEqual({ '100': 5, '50': 1 })
    expect(r.updatedOn).toBe('2026-03-03')
  })
  it('empty extra keeps counts, still stamps', () => {
    const r = addToWallet(base, emptyWallet('2026-02-02'), '2026-03-03')
    expect(r.counts).toEqual(base.counts)
    expect(r.updatedOn).toBe('2026-03-03')
  })
  it('adds a new denomination key', () => {
    const r = addToWallet(base, { v: 1, counts: { '20': 4 } }, '2026-03-03')
    expect(r.counts).toEqual({ '100': 2, '50': 1, '20': 4 })
  })
  it('does not mutate inputs', () => {
    const extra: Wallet = { v: 1, counts: { '100': 1 }, updatedOn: '2026-02-02' }
    addToWallet(base, extra, '2026-03-03')
    expect(base).toEqual({ v: 1, counts: { '100': 2, '50': 1 }, updatedOn: '2026-01-01' })
    expect(extra.counts).toEqual({ '100': 1 })
  })
})
