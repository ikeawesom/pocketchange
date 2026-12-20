// Pure view helpers for the Trips screen. No DOM, no storage.
import { CATEGORIES } from '../../model/types.ts'
import type { Category, CurrencyTotal, Payment, Trip } from '../../model/types.ts'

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

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Epoch ms -> 'YYYY-MM-DD' in the device zone (or tzOffsetMin minutes east of UTC). */
export function dayOf(at: number, tzOffsetMin: number = -new Date().getTimezoneOffset()): string {
  return new Date(at + tzOffsetMin * 60000).toISOString().slice(0, 10)
}

/** Payment price in home minor units at its stored rate, or null when no rate is available. */
export function homeEq(p: Payment, home: string, exponentOf: (code: string) => number): number | null {
  if (p.currency === home) return p.price
  if (p.rate && p.rate.home === home && p.rate.perHome > 0) {
    return Math.round((p.price / 10 ** exponentOf(p.currency) / p.rate.perHome) * 10 ** exponentOf(home))
  }
  return null
}

function addDays(day: string, n: number): string {
  const { y, m, d } = parts(day)
  const t = new Date(Date.UTC(y, m, d + n))
  return `${t.getUTCFullYear()}-${pad2(t.getUTCMonth() + 1)}-${pad2(t.getUTCDate())}`
}

function daysBetween(a: string, b: string): number {
  const pa = parts(a)
  const pb = parts(b)
  return Math.round((Date.UTC(pb.y, pb.m, pb.d) - Date.UTC(pa.y, pa.m, pa.d)) / 86400000)
}

export interface DayBucket {
  day: string
  total: number
}

/**
 * One bucket per day from the first to the last day (trip start/end widen the range when set),
 * empty days included. Payments with no home rate are left out and counted in `excluded`.
 * `minDays` pads short ranges to that many days: backwards from the last day, but not before the trip
 * start (the rest goes forwards, normally still within the trip).
 */
export function dailyBuckets(
  items: Payment[],
  home: string,
  exponentOf: (code: string) => number,
  range: { start?: string; end?: string; minDays?: number } = {},
  tzOffsetMin?: number,
): { days: DayBucket[]; excluded: number } {
  const totals = new Map<string, number>()
  let excluded = 0
  for (const p of items) {
    const day = dayOf(p.at, tzOffsetMin)
    const eq = homeEq(p, home, exponentOf)
    if (eq === null) {
      excluded += 1
      totals.set(day, totals.get(day) ?? 0)
    } else totals.set(day, (totals.get(day) ?? 0) + eq)
  }
  const keys = [...totals.keys(), ...(range.start ? [range.start] : []), ...(range.end ? [range.end] : [])].sort()
  if (keys.length === 0) return { days: [], excluded }
  const days: DayBucket[] = []
  let first = keys[0]
  let last = keys[keys.length - 1]
  const need = (range.minDays ?? 0) - (daysBetween(first, last) + 1)
  if (need > 0) {
    const back = range.start && first >= range.start ? Math.min(need, daysBetween(range.start, first)) : range.start ? 0 : need
    first = addDays(first, -back)
    last = addDays(last, need - back)
  }
  for (let d = first; d <= last; d = addDays(d, 1)) days.push({ day: d, total: totals.get(d) ?? 0 })
  return { days, excluded }
}

export interface CategoryRow {
  category: Category
  total: number
  /** Share of the grand total, 0-100 (rounded). */
  share: number
}

/** Totals per category (absent = other), largest first, zero rows dropped. Unrated payments counted in `excluded`. */
export function categoryTotals(
  items: Payment[],
  home: string,
  exponentOf: (code: string) => number,
): { rows: CategoryRow[]; total: number; excluded: number } {
  const by = new Map<Category, number>()
  let excluded = 0
  let total = 0
  for (const p of items) {
    const eq = homeEq(p, home, exponentOf)
    if (eq === null) {
      excluded += 1
      continue
    }
    const c = p.category ?? 'other'
    by.set(c, (by.get(c) ?? 0) + eq)
    total += eq
  }
  const rows = CATEGORIES.filter((c) => (by.get(c) ?? 0) > 0)
    .map((c) => ({ category: c, total: by.get(c) as number, share: total > 0 ? Math.round(((by.get(c) as number) / total) * 100) : 0 }))
    .sort((a, b) => b.total - a.total)
  return { rows, total, excluded }
}

/** Daily totals for the last `n` days of the range (left-padded with zeros), for the hero mini chart. */
export function lastDayTotals(
  items: Payment[],
  home: string,
  exponentOf: (code: string) => number,
  range: { start?: string; end?: string } = {},
  n = 7,
  tzOffsetMin?: number,
): number[] {
  const t = dailyBuckets(items, home, exponentOf, range, tzOffsetMin).days.slice(-n).map((d) => d.total)
  return [...Array(Math.max(0, n - t.length)).fill(0), ...t]
}

/** Largest category by home-equivalent spend, or null when nothing is categorised and rated. */
export function topCategory(
  items: Payment[],
  home: string,
  exponentOf: (code: string) => number,
): CategoryRow | null {
  return categoryTotals(items, home, exponentOf).rows[0] ?? null
}

/** Home-equivalent sum over all payments; `partial` when any payment has no home rate. */
export function spendSummary(
  items: Payment[],
  home: string,
  exponentOf: (code: string) => number,
): { total: number; partial: boolean; count: number } {
  let total = 0
  let partial = false
  for (const p of items) {
    const eq = homeEq(p, home, exponentOf)
    if (eq === null) partial = true
    else total += eq
  }
  return { total, partial, count: items.length }
}
