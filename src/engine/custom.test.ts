import { describe, expect, it } from 'vitest'
import { clampPick, customOption, pickTotal } from './custom.ts'
import { CURRENCIES } from './registry.ts'
import type { Wallet } from './types.ts'

const thb = CURRENCIES.THB.denominations
const v = (value: number) => String(value)

describe('customOption', () => {
  it('returns null for an empty pick', () => {
    expect(customOption(10000, {}, thb)).toBeNull()
  })
  it('returns null while the pick is short', () => {
    expect(customOption(150000, { [v(50000)]: 1 }, thb)).toBeNull()
  })
  it('exact pick has no change', () => {
    const o = customOption(150000, { [v(100000)]: 1, [v(50000)]: 1 }, thb)
    expect(o).not.toBeNull()
    expect(o!.pay).toBe(150000)
    expect(o!.overpay).toBe(0)
    expect(o!.change).toEqual([])
    expect(o!.handOverCount).toBe(2)
  })
  it('overpay yields an unbounded min-piece change breakdown', () => {
    // 1500.00 for 1235.00 -> 265.00 back = 2x100 + 50 + 10 + 5
    const o = customOption(123500, { [v(100000)]: 1, [v(50000)]: 1 }, thb)
    expect(o!.overpay).toBe(26500)
    expect(o!.change).toEqual([
      { value: 10000, count: 2 },
      { value: 5000, count: 1 },
      { value: 1000, count: 1 },
      { value: 500, count: 1 },
    ])
    expect(o!.changeCount).toBe(5)
  })
  it('ignores junk counts', () => {
    expect(customOption(100, { [v(10000)]: NaN, [v(5000)]: -2 }, thb)).toBeNull()
  })
  it('pickTotal sums in minor units', () => {
    expect(pickTotal({ [v(10000)]: 2, [v(500)]: 3 }, thb)).toBe(21500)
  })
})

describe('clampPick', () => {
  const wallet: Wallet = { v: 1, counts: { [v(10000)]: 2, [v(500)]: 1 } }
  it('caps at the held count and drops what is not held', () => {
    expect(clampPick({ [v(10000)]: 5, [v(500)]: 1, [v(1000)]: 3 }, wallet)).toEqual({ [v(10000)]: 2, [v(500)]: 1 })
  })
  it('null wallet clamps everything away', () => {
    expect(clampPick({ [v(10000)]: 1 }, null)).toEqual({})
  })
})
