import { formatMoney } from '../engine/engine.ts'

/** Thousands separators in the integer part of an already formatted amount. */
export function groupDigits(s: string): string {
  return s.replace(/\d+/, (int) => int.replace(/\B(?=(\d{3})+(?!\d))/g, ','))
}

/** Display money: engine formatMoney plus grouping (฿1,234.50, Rp150,000). */
export function money(amountMinor: number, code: string): string {
  return groupDigits(formatMoney(amountMinor, code))
}
