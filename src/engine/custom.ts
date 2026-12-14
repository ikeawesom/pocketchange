// "My own": the traveller picks the notes and coins to hand over. Ported from cash-aid's
// customOption / clampPick. Integer minor units; the hand-over is bounded by the wallet
// (see clampPick), change comes from the shop's till and is unbounded.
import { minCombo } from './engine.ts'
import type { Denomination, PayOption, Wallet } from './types.ts'

/** Pick keyed like wallet.counts: String(value) -> count. */
export type Pick = Record<string, number>

/** Total of a pick, in minor units. */
export function pickTotal(pick: Pick, denoms: Denomination[]): number {
  let sum = 0
  for (const d of denoms) {
    const n = Math.floor(Number(pick[String(d.value)]))
    if (Number.isFinite(n) && n > 0) sum += d.value * n
  }
  return sum
}

/**
 * Engine-shaped option for a pick, or null while the pick is empty, short of `due`, or the
 * change cannot be made from the denominations. The kind is a placeholder ('onlyOption'):
 * the UI labels this option "My own" itself.
 */
export function customOption(due: number, pick: Pick, denoms: Denomination[]): PayOption | null {
  const handOver: PayOption['handOver'] = []
  let pay = 0
  let handOverCount = 0
  for (const d of denoms) {
    const n = Math.floor(Number(pick[String(d.value)]))
    if (!Number.isFinite(n) || n <= 0) continue
    handOver.push({ value: d.value, count: n })
    pay += d.value * n
    handOverCount += n
  }
  if (handOver.length === 0 || pay < due) return null
  const overpay = pay - due
  const change = minCombo(overpay, denoms)
  if (!change) return null
  return {
    kind: 'onlyOption',
    pay,
    overpay,
    handOver,
    handOverCount,
    change: change.items.map((i) => ({ value: i.value, count: i.count })),
    changeCount: change.count,
  }
}

/** A pick can never exceed what the wallet holds. */
export function clampPick(pick: Pick, wallet: Wallet | null): Pick {
  const held = wallet?.counts ?? {}
  const out: Pick = {}
  for (const k of Object.keys(pick)) {
    const h = held[k]
    const n = Math.min(pick[k], Number.isInteger(h) ? h : 0)
    if (n > 0) out[k] = n
  }
  return out
}
