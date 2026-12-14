// Pure view helpers for the Trips screen. No DOM, no storage.
import type { CurrencyTotal, Payment, Trip } from '../../model/types.ts'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parts(d: string): { y: number; m: number; d: number } {
  return { y: Number(d.slice(0, 4)), m: Number(d.slice(5, 7)) - 1, d: Number(d.slice(8, 10)) }
}

/** 'YYYY-MM-DD' pair -> '12-20 Dec 2026'. Empty string when neither date is set. */
export function formatTripDates(start?: string, end?: string): string {
  if (!start && !end) return ''
  if (start && !end) {
    const s = parts(start)
    return `From ${s.d} ${MONTHS[s.m]} ${s.y}`
  }
  if (!start && end) {
    const e = parts(end)
    return `Until ${e.d} ${MONTHS[e.m]} ${e.y}`
  }
  const s = parts(start as string)
  const e = parts(end as string)
  if (s.y === e.y && s.m === e.m) return s.d === e.d ? `${s.d} ${MONTHS[s.m]} ${s.y}` : `${s.d}-${e.d} ${MONTHS[s.m]} ${s.y}`
  if (s.y === e.y) return `${s.d} ${MONTHS[s.m]} - ${e.d} ${MONTHS[e.m]} ${e.y}`
  return `${s.d} ${MONTHS[s.m]} ${s.y} - ${e.d} ${MONTHS[e.m]} ${e.y}`
}

/** Newest first by createdAt. */
export function sortTripsNewestFirst(trips: Trip[]): Trip[] {
  return [...trips].sort((a, b) => b.createdAt - a.createdAt)
}

/** Sum of home equivalents, or null when any total has no rate (never show a partial sum). */
export function sumHomeEq(totals: CurrencyTotal[]): number | null {
  let sum = 0
  for (const t of totals) {
    if (t.homeEq === null) return null
    sum += t.homeEq
  }
  return sum
}

/** Payments belonging to a trip id ('none' / null = No trip). */
export function paymentsFor(history: Payment[], id: string | null): Payment[] {
  return history.filter((p) => p.tripId === id)
}
