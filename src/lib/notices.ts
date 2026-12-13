import { money } from './money.ts'
// Pure: turns a solve result into the short messages shown under the price.


import type { SolveResult } from '../engine/types.ts'
import type { Currency } from '../data/schema.ts'

export interface Notice {
  kind: 'info' | 'warn' | 'error'
  text: string
}

export function noticesFor(result: SolveResult, currency: Currency): Notice[] {
  const out: Notice[] = []

  if (result.error === 'UNPAYABLE_PRICE' || result.error === 'INSUFFICIENT_CASH') {
    out.push({ kind: 'error', text: 'Not enough cash in your wallet for this price' })
    return out
  }
  if (result.error) return out

  if (result.roundedTo !== null) {
    const to = money(result.roundedTo, currency.code)
    if (currency.cashRounding) {
      out.push({ kind: 'info', text: `Till rounds to ${to}` })
    } else {
      const smallest = currency.denominations[currency.denominations.length - 1]
      const small = smallest ? ` - the smallest coin is ${smallest.label}` : ''
      out.push({ kind: 'info', text: `Rounded up to ${to}${small}` })
    }
  }

  if (result.capRelaxed) {
    out.push({ kind: 'warn', text: 'Only option - it overpays more than usual' })
  }
  return out
}
