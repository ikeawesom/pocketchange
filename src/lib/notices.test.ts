import { describe, expect, test } from 'vitest'
import { noticesFor } from './notices.ts'
import { solve } from '../engine/engine.ts'
import { ALL_CURRENCIES } from '../data/index.ts'
import type { SolveResult } from '../engine/types.ts'

const cur = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)!

describe('noticesFor', () => {
  test('no notices for a plain exact price', () => {
    expect(noticesFor(solve(10000, 'THB'), cur('THB'))).toEqual([])
  })

  test('cash rounding currency says "Till rounds to"', () => {
    const r = solve(1237, 'MYR')
    expect(r.roundedTo).not.toBeNull()
    const n = noticesFor(r, cur('MYR'))
    expect(n).toHaveLength(1)
    expect(n[0].kind).toBe('info')
    expect(n[0].text).toMatch(/^Till rounds to RM/)
  })

  test('off-grid price without cash rounding says rounded up + smallest coin', () => {
    const thb = cur('THB')
    const r = solve(101, 'THB')
    expect(r.roundedTo).not.toBeNull()
    const n = noticesFor(r, thb)
    expect(n[0].text).toMatch(/^Rounded up to ฿/)
    expect(n[0].text).toContain(`the smallest coin is ${thb.denominations.at(-1)!.label}`)
  })

  test('wallet errors', () => {
    const base = solve(100, 'THB')
    for (const error of ['UNPAYABLE_PRICE', 'INSUFFICIENT_CASH'] as const) {
      const n = noticesFor({ ...base, options: [], error }, cur('THB'))
      expect(n).toEqual([{ kind: 'error', text: 'Not enough cash in your wallet for this price' }])
    }
  })

  test('capRelaxed warns', () => {
    const r: SolveResult = { ...solve(100, 'THB'), capRelaxed: true }
    expect(noticesFor(r, cur('THB'))).toEqual([
      { kind: 'warn', text: 'Only option - it overpays more than usual' },
    ])
  })
})
