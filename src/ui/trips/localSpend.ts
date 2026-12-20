// Exact spend per payment currency (no conversion). Counts every payment, rated or not.
import type { Payment } from '../../model/types.ts'

export interface LocalSpend {
  currency: string
  /** Sum of prices, minor units of `currency`. */
  spent: number
}

/**
 * Per-currency sum of prices. Ordered by payment count, most first (ties by code): raw minor units are not
 * comparable across currencies. Zero totals dropped.
 */
export function localSpend(items: Payment[]): LocalSpend[] {
  const by = new Map<string, { spent: number; n: number }>()
  for (const p of items) {
    const cur = by.get(p.currency) ?? { spent: 0, n: 0 }
    by.set(p.currency, { spent: cur.spent + p.price, n: cur.n + 1 })
  }
  return [...by]
    .filter(([, v]) => v.spent > 0)
    .sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))
    .map(([currency, v]) => ({ currency, spent: v.spent }))
}
