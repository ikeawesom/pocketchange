// Per-currency fixture tests (CLAUDE.md testing rule): every shipped currency
// gets at least one case needing coins and one needing its largest note, plus
// its cash-rounding rule when it has one.
import { describe, expect, it } from 'vitest'
import { ALL_CURRENCIES } from './index.ts'
import { solve } from '../engine/engine.ts'
import type { ComboItem } from '../engine/types.ts'

const sum = (items: ComboItem[]) => items.reduce((s, it) => s + it.value * it.count, 0)

describe.each(ALL_CURRENCIES.map((c) => [c.code, c] as const))('%s fixtures', (code, c) => {
  const notes = c.denominations.filter((d) => d.type === 'note')
  const coins = c.denominations.filter((d) => d.type === 'coin')
  const largest = notes[0]

  it('pays a price equal to its largest note with exactly that note', () => {
    const r = solve(largest.value, code)
    expect(r.error).toBeNull()
    expect(r.roundedTo).toBeNull()
    const exact = r.options.find((o) => o.kind === 'exact')
    expect(exact?.handOver.map(({ value, count }) => ({ value, count }))).toEqual([{ value: largest.value, count: 1 }])
  })

  it('uses its largest note for a price of largest plus next note', () => {
    // No single piece covers it, so the simplest (2-piece, least overpay) option must use it.
    const price = largest.value + (notes[1]?.value ?? 0)
    const r = solve(price, code)
    expect(r.error).toBeNull()
    const simplest = r.options.find((o) => o.kind === 'simplest') ?? r.options[0]
    expect(simplest.handOver.some((it) => it.value === largest.value)).toBe(true)
  })

  it.runIf(coins.length > 0)('needs a coin for a price ending in its smallest coin', () => {
    const smallestCoin = coins[coins.length - 1]
    const price = notes[notes.length - 1].value + smallestCoin.value
    const r = solve(price, code)
    expect(r.error).toBeNull()
    const exact = r.options.find((o) => o.kind === 'exact')
    expect(exact).toBeDefined()
    expect(sum(exact!.handOver)).toBe(price)
    expect(exact!.handOver.some((it) => coins.some((k) => k.value === it.value))).toBe(true)
  })

  it('keeps every option arithmetically consistent across a price sweep', () => {
    const step = c.denominations[c.denominations.length - 1].value
    for (let k = 1; k <= 40; k++) {
      const price = step * k * 7
      const r = solve(price, code)
      expect(r.error).toBeNull()
      const target = r.roundedTo ?? price
      for (const o of r.options) {
        expect(sum(o.handOver)).toBe(o.pay)
        expect(sum(o.change)).toBe(o.overpay)
        expect(o.pay - target).toBe(o.overpay)
      }
    }
  })

  it.runIf(c.cashRounding !== null)('applies its cash rounding rule to an off-step price', () => {
    const { step, rule } = c.cashRounding!
    const base = largest.value
    const down = base + 1 // remainder 1
    const r = solve(down, code)
    expect(r.error).toBeNull()
    const expected = rule === 'up' || 1 * 2 >= step ? base + step : base
    expect(r.roundedTo).toBe(expected)
  })
})
