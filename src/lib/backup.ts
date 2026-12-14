// Backup build / parse and whole-app storage read / write / clear. Pure apart from the storage calls.
import { ALL_CURRENCIES } from '../data/index.ts'
import { sanitizeHistory, isHistory } from '../history/history.ts'
import { isTrips } from '../trips/trips.ts'
import { sanitizeWallet } from '../wallet/wallet.ts'
import { isOverrides } from '../rates/rates.ts'
import { SCHEMA_VERSION } from '../model/types.ts'
import type { BackupData, BackupFile, BackupSummary, ThemeChoice, Trip, Wallets } from '../model/types.ts'
import { isPositiveNumber, isString, readJSON, remove, writeJSON } from './storage.ts'

const isRec = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isTheme = (v: unknown): v is ThemeChoice => v === 'system' || v === 'light' || v === 'dark'
const anyValue = (_v: unknown): _v is unknown => true
const known = new Set(ALL_CURRENCIES.map((c) => c.code))

export function buildBackup(data: BackupData, now: number): BackupFile {
  return { app: 'pocketchange', schema: SCHEMA_VERSION, exportedAt: now, data }
}

function code(v: unknown): string | null {
  return typeof v === 'string' && known.has(v) ? v : null
}

export function parseBackup(
  text: string,
): { ok: true; file: BackupFile; summary: BackupSummary } | { ok: false; error: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This file is not a PocketChange backup - it could not be read.' }
  }
  if (!isRec(raw) || raw.app !== 'pocketchange') {
    return { ok: false, error: 'This file is not a PocketChange backup.' }
  }
  if (typeof raw.schema !== 'number' || !Number.isInteger(raw.schema) || raw.schema < 1) {
    return { ok: false, error: 'This backup is damaged - its version is missing.' }
  }
  if (raw.schema > SCHEMA_VERSION) {
    return { ok: false, error: 'This backup is from a newer version of PocketChange - update the app first.' }
  }
  if (raw.schema < SCHEMA_VERSION) {
    return { ok: false, error: 'This backup is from an older version of PocketChange and cannot be restored.' }
  }
  const d = raw.data
  if (!isRec(d) || typeof raw.exportedAt !== 'number' || !Number.isFinite(raw.exportedAt)) {
    return { ok: false, error: 'This backup is damaged - its contents are missing.' }
  }
  if (!isTrips(d.trips) || !Array.isArray(d.history) || !isRec(d.wallets) || !isRec(d.lowCash) || !isRec(d.rateOverrides)) {
    return { ok: false, error: 'This backup is damaged - some sections are malformed.' }
  }

  const wallets: Wallets = {}
  for (const c of ALL_CURRENCIES) {
    const w = sanitizeWallet(d.wallets[c.code], c)
    if (w) wallets[c.code] = w
  }
  const lowCash: Record<string, number> = {}
  for (const [k, v] of Object.entries(d.lowCash)) {
    if (known.has(k) && isPositiveNumber(v)) lowCash[k] = v
  }
  const overrides: Record<string, number> = {}
  if (isOverrides(d.rateOverrides)) {
    for (const [k, v] of Object.entries(d.rateOverrides)) if (known.has(k)) overrides[k] = v
  }
  const trips: Trip[] = d.trips
  const tripIds = new Set(trips.map((t) => t.id))
  const history = sanitizeHistory(d.history).filter((p) => known.has(p.currency))
  const activeTrip = typeof d.activeTrip === 'string' && tripIds.has(d.activeTrip) ? d.activeTrip : null

  const data: BackupData = {
    currency: code(d.currency),
    home: code(d.home),
    theme: isTheme(d.theme) ? d.theme : null,
    trips: trips.map((t) => ({ ...t, currencies: t.currencies.filter((c) => known.has(c)) })),
    activeTrip,
    history,
    wallets,
    lowCash,
    rateOverrides: overrides,
  }
  const file: BackupFile = { app: 'pocketchange', schema: SCHEMA_VERSION, exportedAt: raw.exportedAt, data }
  const currencies = [...new Set([...Object.keys(wallets), ...history.map((p) => p.currency)])].sort()
  return {
    ok: true,
    file,
    summary: { exportedAt: file.exportedAt, trips: trips.length, payments: history.length, currencies },
  }
}

export function readAllData(): BackupData {
  const wallets: Wallets = {}
  const lowCash: Record<string, number> = {}
  for (const c of ALL_CURRENCIES) {
    const w = sanitizeWallet(readJSON('wallet.' + c.code, anyValue, null), c)
    if (w) wallets[c.code] = w
    const low = readJSON('lowCash.' + c.code, isPositiveNumber, 0)
    if (low > 0) lowCash[c.code] = low
  }
  return {
    currency: readJSON<string | null>('currency', isString, null),
    home: readJSON<string | null>('home', isString, null),
    theme: readJSON<ThemeChoice | null>('theme', isTheme, null),
    trips: readJSON<Trip[]>('trips', isTrips, []),
    activeTrip: readJSON<string | null>('activeTrip', isString, null),
    history: readJSON('history', isHistory, []),
    wallets,
    lowCash,
    rateOverrides: readJSON('rateOverrides', isOverrides, {}),
  }
}

function setOrRemove(name: string, v: unknown): void {
  if (v === null) remove(name)
  else writeJSON(name, v)
}

/** Replace stored data with `data` (clears first so nothing stale survives). */
export function writeAllData(data: BackupData): void {
  clearAllData()
  writeJSON('schema', SCHEMA_VERSION)
  setOrRemove('currency', data.currency)
  setOrRemove('home', data.home)
  setOrRemove('theme', data.theme)
  writeJSON('trips', data.trips)
  setOrRemove('activeTrip', data.activeTrip)
  writeJSON('history', data.history)
  writeJSON('rateOverrides', data.rateOverrides)
  for (const [c, w] of Object.entries(data.wallets)) writeJSON('wallet.' + c, w)
  for (const [c, n] of Object.entries(data.lowCash)) writeJSON('lowCash.' + c, n)
}

export function clearAllData(): void {
  for (const n of ['schema', 'currency', 'home', 'theme', 'trips', 'activeTrip', 'history', 'rateOverrides', 'onboarding', 'tour', 'rates']) {
    remove(n)
  }
  for (const c of ALL_CURRENCIES) {
    remove('wallet.' + c.code)
    remove('lowCash.' + c.code)
  }
}
