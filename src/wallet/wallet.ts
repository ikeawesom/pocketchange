// Pure wallet helpers (slice 5). No storage, no DOM. All money is integer minor units.
// The wallet bounds only what is handed over; change is never bounded (standing rule 3).
import { applyPayment, proposeChangerMix, walletTotal } from '../engine/engine.ts'
import type { ComboItem, Wallet } from '../engine/types.ts'
import type { Currency } from '../data/schema.ts'

const MAX_COUNT = 9999
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** Validate + clean a stored value. Null for anything not `{v:1, counts:object}`. */
export function sanitizeWallet(v: unknown, currency: Currency): Wallet | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const raw = v as { v?: unknown; counts?: unknown; updatedOn?: unknown }
  if (raw.v !== 1) return null
  if (typeof raw.counts !== 'object' || raw.counts === null || Array.isArray(raw.counts)) return null

  const valid = new Set(currency.denominations.map((d) => String(d.value)))
  const counts: Record<string, number> = {}
  for (const [k, c] of Object.entries(raw.counts as Record<string, unknown>)) {
    if (!valid.has(k)) continue
    if (typeof c !== 'number' || !Number.isFinite(c)) continue
    const n = Math.max(0, Math.floor(c))
    if (n > 0) counts[k] = n
  }
  const w: Wallet = { v: 1, counts }
  if (typeof raw.updatedOn === 'string' && DAY_RE.test(raw.updatedOn)) w.updatedOn = raw.updatedOn
  return w
}

/** Empty wallet, updatedOn = today. */
export function emptyWallet(today: string): Wallet {
  return { v: 1, counts: {}, updatedOn: today }
}

/** New wallet with denomination `value` set to `count` (int, clamped 0..9999); 0 removes the key. */
export function setCount(w: Wallet, value: number, count: number): Wallet {
  const n = Number.isFinite(count) ? Math.min(MAX_COUNT, Math.max(0, Math.floor(count))) : 0
  const counts = { ...w.counts }
  const k = String(value)
  if (n === 0) delete counts[k]
  else counts[k] = n
  return { ...w, counts }
}

/** Sum two wallets per denomination into a new wallet stamped `today`; inputs are not mutated. */
export function addToWallet(base: Wallet, extra: Wallet, today: string): Wallet {
  const counts: Record<string, number> = { ...base.counts }
  for (const [k, n] of Object.entries(extra.counts)) {
    const sum = (counts[k] ?? 0) + n
    if (sum > 0) counts[k] = Math.min(MAX_COUNT, sum)
  }
  return { ...base, counts, updatedOn: today }
}

/** Parse an optional "home amount exchanged" field: a positive number or null. */
export function parseExchanged(input: string): number | null {
  const t = input.trim()
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null
  const n = Number(t)
  return n > 0 && Number.isFinite(n) ? n : null
}

/** Total in minor units. */
export function total(w: Wallet | null, currency: Currency): number {
  return walletTotal(w, currency.denominations)
}

/** Piece counts split by note / coin. */
export function pieceCounts(w: Wallet | null, currency: Currency): { notes: number; coins: number } {
  let notes = 0
  let coins = 0
  if (!w || !w.counts) return { notes, coins }
  for (const d of currency.denominations) {
    const c: unknown = w.counts[String(d.value)]
    if (!Number.isInteger(c) || (c as number) <= 0) continue
    if (d.type === 'note') notes += c as number
    else coins += c as number
  }
  return { notes, coins }
}

/** Value of the largest note (largest denomination if the currency has no notes). */
export function defaultLowThreshold(currency: Currency): number {
  const notes = currency.denominations.filter((d) => d.type === 'note')
  const pool = notes.length > 0 ? notes : currency.denominations
  return pool.reduce((m, d) => Math.max(m, d.value), 0)
}

/** True when the wallet exists and holds less than `threshold`. */
export function isLow(w: Wallet | null, currency: Currency, threshold: number): boolean {
  return w !== null && total(w, currency) < threshold
}

/** Opening proposal for onboarding. `rate` = foreign MAJOR per 1 home MAJOR. */
export function proposeOpening(
  homeAmountMajor: number,
  rate: number,
  currency: Currency,
  today: string,
): Wallet {
  // Must pass currency.denominations by reference: the engine finds the exponent by identity.
  const counts = proposeChangerMix(homeAmountMajor, rate, currency.denominations)
  return { v: 1, counts, updatedOn: today }
}

/** Apply a confirmed payment; stamps updatedOn. */
export function pay(
  w: Wallet,
  handOver: ComboItem[],
  change: ComboItem[],
  today: string,
): { wallet: Wallet; drift: boolean } {
  const r = applyPayment(w, handOver, change)
  return { wallet: { ...r.wallet, updatedOn: today }, drift: r.drift }
}

/** Sum of items in minor units. */
export function itemsTotal(items: ComboItem[]): number {
  let t = 0
  for (const it of items) t += it.value * it.count
  return t
}

/** Parse a typed major-unit amount into integer minor units; string math only. */
export function parseMajor(input: string, minorUnits: number): number | null {
  const s = input.trim()
  const m = /^(\d+)(?:\.(\d+))?$/.exec(s)
  if (!m) return null
  const frac = m[2] ?? ''
  if (frac.length > minorUnits) return null
  const digits = m[1] + frac.padEnd(minorUnits, '0')
  const n = Number(digits)
  return Number.isSafeInteger(n) ? n : null
}

/** Local date YYYY-MM-DD. */
export function isoDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
