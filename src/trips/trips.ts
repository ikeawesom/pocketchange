// Pure trip helpers. No storage, no DOM. Dates are optional 'YYYY-MM-DD' labels.
import { filterHistory } from '../history/history.ts'
import type { CurrencyTotal, History, Trip, TripFilter } from '../model/types.ts'

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
export const TRIP_NAME_MAX = 40

const COUNTRY: Record<string, string> = {
  THB: 'Thailand', JPY: 'Japan', KRW: 'South Korea', TWD: 'Taiwan', VND: 'Vietnam',
  IDR: 'Indonesia', MYR: 'Malaysia', SGD: 'Singapore', PHP: 'Philippines', HKD: 'Hong Kong',
  CNY: 'China', USD: 'United States', EUR: 'Europe', GBP: 'United Kingdom', AUD: 'Australia',
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function validDay(d: string): boolean {
  return DAY_RE.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z'))
}

function checkFields(name: string, start?: string, end?: string): string {
  const n = name.trim()
  if (!n || n.length > TRIP_NAME_MAX) throw new Error('Trip name must be 1 to 40 characters')
  if (start !== undefined && !validDay(start)) throw new Error('Invalid start date')
  if (end !== undefined && !validDay(end)) throw new Error('Invalid end date')
  if (start !== undefined && end !== undefined && start > end) throw new Error('Start must not be after end')
  return n
}

export function createTrip(
  trips: Trip[],
  input: { name: string; start?: string; end?: string },
  now: number,
  id: string,
): Trip[] {
  const name = checkFields(input.name, input.start, input.end)
  const trip: Trip = { id, name, currencies: [], createdAt: now }
  if (input.start !== undefined) trip.start = input.start
  if (input.end !== undefined) trip.end = input.end
  return [...trips, trip]
}

/** Patch keys present with value undefined clear that date. */
export function renameTrip(
  trips: Trip[],
  id: string,
  patch: { name?: string; start?: string; end?: string },
): Trip[] {
  return trips.map((t) => {
    if (t.id !== id) return t
    const merged = {
      name: 'name' in patch && patch.name !== undefined ? patch.name : t.name,
      start: 'start' in patch ? patch.start : t.start,
      end: 'end' in patch ? patch.end : t.end,
    }
    const name = checkFields(merged.name, merged.start, merged.end)
    const next: Trip = { id: t.id, name, currencies: t.currencies, createdAt: t.createdAt }
    if (merged.start !== undefined) next.start = merged.start
    if (merged.end !== undefined) next.end = merged.end
    return next
  })
}

export function deleteTrip(trips: Trip[], history: History, id: string): { trips: Trip[]; history: History } {
  return {
    trips: trips.filter((t) => t.id !== id),
    history: history.map((p) => (p.tripId === id ? { ...p, tripId: null } : p)),
  }
}

export function learnCurrency(trips: Trip[], id: string | null, code: string): Trip[] {
  if (id === null) return trips
  return trips.map((t) => (t.id === id && !t.currencies.includes(code) ? { ...t, currencies: [...t.currencies, code] } : t))
}

/** 'THB' or 'Thailand' -> 'Thailand Dec 2026'. Unknown codes are used as given. */
export function suggestName(countryOrCode: string, date: Date): string {
  const base = COUNTRY[countryOrCode] ?? countryOrCode
  return `${base} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function tripTotals(
  history: History,
  filter: TripFilter,
  exponentOf: (code: string) => number,
  home: { code: string; minorUnits: number },
): CurrencyTotal[] {
  const by = new Map<string, CurrencyTotal>()
  for (const p of filterHistory(history, filter)) {
    let t = by.get(p.currency)
    if (!t) {
      t = { currency: p.currency, spent: 0, count: 0, homeEq: 0 }
      by.set(p.currency, t)
    }
    t.spent += p.price
    t.count += 1
    let eq: number | null
    if (p.currency === home.code) eq = p.price
    else if (p.rate && p.rate.home === home.code) {
      eq = Math.round((p.price / 10 ** exponentOf(p.currency) / p.rate.perHome) * 10 ** home.minorUnits)
    } else eq = null
    t.homeEq = t.homeEq === null || eq === null ? null : t.homeEq + eq
  }
  return [...by.values()]
}

export function isTrips(v: unknown): v is Trip[] {
  return (
    Array.isArray(v) &&
    v.every(
      (t) =>
        typeof t === 'object' && t !== null &&
        typeof t.id === 'string' && t.id !== '' &&
        typeof t.name === 'string' && t.name.trim() !== '' &&
        (t.start === undefined || (typeof t.start === 'string' && DAY_RE.test(t.start))) &&
        (t.end === undefined || (typeof t.end === 'string' && DAY_RE.test(t.end))) &&
        Array.isArray(t.currencies) && t.currencies.every((c: unknown) => typeof c === 'string') &&
        typeof t.createdAt === 'number',
    )
  )
}
