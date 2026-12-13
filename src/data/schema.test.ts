import { describe, expect, it } from 'vitest'
import { ALL_CURRENCIES } from './index.ts'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const HEX = /^#[0-9A-F]{6}$/i

describe.each(ALL_CURRENCIES.map((c) => [c.code, c] as const))('%s dataset', (_code, c) => {
  it('has an uppercase ISO 4217 code and a name and symbol', () => {
    expect(c.code).toMatch(/^[A-Z]{3}$/)
    expect(c.name.length).toBeGreaterThan(0)
    expect(c.symbol.length).toBeGreaterThan(0)
  })

  it('uses a cash exponent of 0 or 2', () => {
    expect([0, 2]).toContain(c.minorUnits)
  })

  it('lists positive integer, unique values sorted strictly descending', () => {
    expect(c.denominations.length).toBeGreaterThan(1)
    c.denominations.forEach((d, i) => {
      expect(Number.isInteger(d.value) && d.value > 0).toBe(true)
      if (i > 0) expect(d.value).toBeLessThan(c.denominations[i - 1].value)
    })
  })

  it('has at least one note, notes above coins, and well-formed chips', () => {
    expect(c.denominations.some((d) => d.type === 'note')).toBe(true)
    const firstCoin = c.denominations.findIndex((d) => d.type === 'coin')
    if (firstCoin >= 0) {
      expect(c.denominations.slice(firstCoin).every((d) => d.type === 'coin')).toBe(true)
    }
    for (const d of c.denominations) {
      expect(d.label.length).toBeGreaterThan(0)
      expect(d.color).toMatch(HEX)
      expect(['light', 'dark']).toContain(d.ink)
    }
  })

  it('has a valid cash rounding rule or null', () => {
    if (c.cashRounding === null) return
    const { step, rule } = c.cashRounding
    expect(Number.isInteger(step) && step > 1).toBe(true)
    expect(['nearest', 'up']).toContain(rule)
    // Every rounded total must be payable with the circulating pieces.
    const smallest = c.denominations[c.denominations.length - 1].value
    expect(step % smallest).toBe(0)
  })

  it('records sources, at least one primary, with dates', () => {
    expect(c.sources.length).toBeGreaterThan(0)
    expect(c.sources.some((s) => s.primary)).toBe(true)
    for (const s of c.sources) {
      expect(s.url).toMatch(/^https:\/\//)
      expect(s.checkedOn).toMatch(DATE)
      expect(s.publisher.length).toBeGreaterThan(0)
      expect(s.covers.length).toBeGreaterThan(0)
    }
    expect(c.verifiedOn).toMatch(DATE)
  })

  it('gives every exclusion a reason', () => {
    for (const e of c.excluded) expect(e.reason.length).toBeGreaterThan(0)
  })
})
