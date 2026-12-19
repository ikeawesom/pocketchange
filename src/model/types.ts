// Frozen contract for the redesign data layer (trips, history, backup).
// All money is integer minor units. Pure types only - no logic here.
import type { ComboItem, Wallet } from '../engine/types.ts'

/** Storage schema version. A stored `schema` other than this wipes the old keys (no migration). */
export const SCHEMA_VERSION = 2

/** 'YYYY-MM-DD' calendar day. */
export type IsoDay = string

export interface Trip {
  id: string
  name: string
  /** Optional label dates; never drive behaviour. */
  start?: IsoDay
  end?: IsoDay
  /** ISO 4217 codes, learned from payments made while this trip was active, in first-seen order. */
  currencies: string[]
  createdAt: number
}

/** Rate captured at payment time: 1 unit of `home` = `perHome` units of the payment currency. */
export interface PaymentRate {
  home: string
  perHome: number
  asOf: number
}

/** Fixed payment categories (DECISIONS 19). A payment without one counts as 'other' in stats. */
export const CATEGORIES = ['food', 'transport', 'shopping', 'stay', 'other'] as const
export type Category = (typeof CATEGORIES)[number]
export const CATEGORY_LABEL: Record<Category, string> = {
  food: 'Food',
  transport: 'Transport',
  shopping: 'Shopping',
  stay: 'Stay',
  other: 'Other',
}

export interface Payment {
  id: string
  /** Epoch ms. */
  at: number
  /** null = "No trip". */
  tripId: string | null
  currency: string
  /** Price due, minor units. */
  price: number
  /** Total handed over, minor units. */
  pay: number
  changeTotal: number
  handOver: ComboItem[]
  change: ComboItem[]
  /** True when the user modified the change in the Paid sheet. */
  override: boolean
  /** Optional note, trimmed, max 40 chars. */
  note?: string
  /** Optional category; absent = 'other' in stats. */
  category?: Category
  /** null when no rate was available (home == currency counts as perHome 1). */
  rate: PaymentRate | null
}

/** Newest first. */
export type History = Payment[]
export const HISTORY_CAP = 2000
export const NOTE_MAX = 40

/** Trip filter for History and totals. */
export type TripFilter = { kind: 'all' } | { kind: 'none' } | { kind: 'trip'; id: string }

export interface CurrencyTotal {
  currency: string
  /** Net spent = sum of max(0, pay - changeTotal) = price paid, minor units of `currency`. */
  spent: number
  count: number
  /** Home-currency equivalent in home minor units, from each payment's stored rate; null if any payment lacked a rate. */
  homeEq: number | null
}

export type Wallets = Record<string, Wallet>

/** Everything a backup carries. Keys mirror storage names. */
export interface BackupData {
  currency: string | null
  home: string | null
  theme: ThemeChoice | null
  trips: Trip[]
  activeTrip: string | null
  history: History
  wallets: Wallets
  lowCash: Record<string, number>
  rateOverrides: Record<string, number>
}

export interface BackupFile {
  app: 'pocketchange'
  schema: number
  exportedAt: number
  data: BackupData
}

export interface BackupSummary {
  exportedAt: number
  trips: number
  payments: number
  currencies: string[]
}

export type ThemeChoice = 'system' | 'light' | 'dark'
