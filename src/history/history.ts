// Pure payment-history helpers (newest first). No storage, no DOM.
import { applyPayment } from '../engine/engine.ts'
import type { ComboItem, Wallet } from '../engine/types.ts'
import { HISTORY_CAP, NOTE_MAX } from '../model/types.ts'
import type { History, Payment, TripFilter, Wallets } from '../model/types.ts'

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v)
const isRec = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function isItems(v: unknown): v is ComboItem[] {
  return Array.isArray(v) && v.every((i) => isRec(i) && isInt(i.value) && i.value > 0 && isInt(i.count) && i.count > 0)
}

function isRate(v: unknown): boolean {
  return (
    isRec(v) &&
    typeof v.home === 'string' &&
    typeof v.perHome === 'number' && Number.isFinite(v.perHome) && v.perHome > 0 &&
    typeof v.asOf === 'number' && Number.isFinite(v.asOf)
  )
}

export function isPayment(v: unknown): v is Payment {
  if (!isRec(v)) return false
  return (
    typeof v.id === 'string' && v.id !== '' &&
    typeof v.at === 'number' && Number.isFinite(v.at) &&
    (v.tripId === null || typeof v.tripId === 'string') &&
    typeof v.currency === 'string' && /^[A-Z]{3}$/.test(v.currency) &&
    isInt(v.price) && v.price >= 0 &&
    isInt(v.pay) && v.pay >= 0 &&
    isInt(v.changeTotal) && v.changeTotal >= 0 &&
    isItems(v.handOver) && isItems(v.change) &&
    typeof v.override === 'boolean' &&
    (v.note === undefined || (typeof v.note === 'string' && v.note.length <= NOTE_MAX)) &&
    (v.rate === null || isRate(v.rate))
  )
}

/** Keep only well-formed entries; a bad entry never fails the whole list. */
export function sanitizeHistory(v: unknown): History {
  return Array.isArray(v) ? v.filter(isPayment) : []
}

export function isHistory(v: unknown): v is History {
  return Array.isArray(v) && v.every(isPayment)
}

/** Prepend, cap at HISTORY_CAP (oldest dropped), normalise the note. */
export function recordPayment(history: History, p: Payment): History {
  const { note, ...rest } = p
  const entry: Payment = { ...rest }
  const n = (note ?? '').trim().slice(0, NOTE_MAX)
  if (n) entry.note = n
  return [entry, ...history].slice(0, HISTORY_CAP)
}

/** Reverse a payment: give back the hand-over, take back the change. Null if id unknown. */
export function undoPayment(
  history: History,
  wallets: Wallets,
  id: string,
  today: string,
): { history: History; wallets: Wallets; drift: boolean } | null {
  const p = history.find((h) => h.id === id)
  if (!p) return null
  const { wallet, drift } = applyPayment(wallets[p.currency] ?? null, p.change, p.handOver)
  const counts: Record<string, number> = {}
  for (const [k, n] of Object.entries(wallet.counts)) if (n > 0) counts[k] = n
  const next: Wallet = { v: 1, counts, updatedOn: today }
  return {
    history: history.filter((h) => h.id !== id),
    wallets: { ...wallets, [p.currency]: next },
    drift,
  }
}

export function filterHistory(history: History, filter: TripFilter): History {
  if (filter.kind === 'all') return history
  if (filter.kind === 'none') return history.filter((p) => p.tripId === null)
  return history.filter((p) => p.tripId === filter.id)
}

/** Group by local calendar day (tzOffsetMin = minutes east of UTC; default = device zone). */
export function groupByDay(
  history: History,
  tzOffsetMin: number = -new Date().getTimezoneOffset(),
): { day: string; items: History }[] {
  const out: { day: string; items: History }[] = []
  for (const p of history) {
    const day = new Date(p.at + tzOffsetMin * 60000).toISOString().slice(0, 10)
    const last = out[out.length - 1]
    if (last && last.day === day) last.items.push(p)
    else out.push({ day, items: [p] })
  }
  return out
}
