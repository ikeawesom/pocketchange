// Exchange-rate logic. Pure and DOM-free: no storage, no timers. The only
// network origin in the app is RATES_ORIGIN (open.er-api.com). Floats appear
// here for display conversion only and never flow back into the engine.

export const RATES_ORIGIN = 'https://open.er-api.com'
export const ATTRIBUTION_URL = 'https://www.exchangerate-api.com'
export const STALE_MS = 24 * 60 * 60 * 1000

export interface RatesCache {
  v: 1
  base: string
  fetchedAt: number // ms epoch
  providerUpdatedAt: number // ms epoch
  rates: Record<string, number>
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isGoodRate = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
const isFiniteNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

export function isRatesCache(v: unknown): v is RatesCache {
  if (!isRecord(v)) return false
  if (v.v !== 1 || typeof v.base !== 'string') return false
  if (!isFiniteNum(v.fetchedAt) || !isFiniteNum(v.providerUpdatedAt)) return false
  if (!isRecord(v.rates)) return false
  return Object.values(v.rates).every(isGoodRate)
}

export function isOverrides(v: unknown): v is Record<string, number> {
  if (!isRecord(v)) return false
  return Object.entries(v).every(([k, val]) => /^[A-Z]{3}$/.test(k) && isGoodRate(val))
}

export function parseApiResponse(json: unknown, base: string, now: number): RatesCache | null {
  if (!isRecord(json)) return null
  if (json.result !== 'success' || json.base_code !== base) return null
  if (!isRecord(json.rates)) return null
  const rates: Record<string, number> = {}
  for (const [k, val] of Object.entries(json.rates)) {
    if (isGoodRate(val)) rates[k] = val
  }
  if (Object.keys(rates).length === 0) return null
  const unix = json.time_last_update_unix
  const providerUpdatedAt = isFiniteNum(unix) ? unix * 1000 : now
  return { v: 1, base, fetchedAt: now, providerUpdatedAt, rates }
}

export function isStale(cache: RatesCache | null, base: string, now: number): boolean {
  if (!cache || cache.base !== base) return true
  return now - cache.fetchedAt > STALE_MS
}

export async function fetchRates(
  base: string,
  now: number,
  fetchImpl: typeof fetch = fetch,
): Promise<RatesCache> {
  const res = await fetchImpl(`${RATES_ORIGIN}/v6/latest/${base}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`rates: HTTP ${res.status}`)
  let json: unknown
  try {
    json = await res.json()
  } catch {
    throw new Error('rates: bad response')
  }
  const parsed = parseApiResponse(json, base, now)
  if (!parsed) throw new Error('rates: unexpected response shape')
  return parsed
}

// rate = foreign MAJOR units per 1 home MAJOR unit.
export function rateFor(
  foreign: string,
  home: string,
  cache: RatesCache | null,
  overrides: Record<string, number>,
): { rate: number; source: 'same' | 'manual' | 'live' | 'none' } {
  if (foreign === home) return { rate: 1, source: 'same' }
  const o = overrides[foreign]
  if (isGoodRate(o)) return { rate: o, source: 'manual' }
  if (cache && cache.base === home) {
    const r = cache.rates[foreign]
    if (isGoodRate(r)) return { rate: r, source: 'live' }
  }
  return { rate: NaN, source: 'none' }
}

// Display-only: foreign minor units -> integer home minor units.
export function toHome(
  priceMinor: number,
  foreignMinorUnits: number,
  rate: number,
  homeMinorUnits: number,
): number | null {
  if (!isGoodRate(rate)) return null
  const foreignMajor = priceMinor / 10 ** foreignMinorUnits
  return Math.round((foreignMajor / rate) * 10 ** homeMinorUnits)
}

export function ageLabel(ms: number): string {
  const s = ms / 1000
  if (s < 60) return 'just now'
  const min = Math.floor(s / 60)
  if (min < 60) return `${min} min ago`
  const h = Math.floor(min / 60)
  if (h < 48) return `${h} h ago`
  return `${Math.floor(h / 24)} days ago`
}
