// Frozen contract for the shared app state (R4 implements it in AppState.tsx; R5-R8 consume it).
// One Preact context; every mutation persists to storage through src/lib/storage.ts names.
import type { ComboItem, Wallet } from '../engine/types.ts'
import type { Category, History, IsoDay, ThemeChoice, Trip, Wallets } from '../model/types.ts'

export interface PaidInput {
  currency: string
  price: number
  handOver: ComboItem[]
  change: ComboItem[]
  override: boolean
  note?: string
  category?: Category
}

export interface AppStateValue {
  home: string
  setHome(code: string): void

  /** Every stored wallet, keyed by currency code. Missing key = not tracking that currency. */
  wallets: Wallets
  setWallet(code: string, wallet: Wallet | null): void
  lowCash: Record<string, number>
  setLowCash(code: string, minor: number): void

  trips: Trip[]
  /** null = "No trip". */
  activeTrip: string | null
  setActiveTrip(id: string | null): void
  /** Returns the new id and makes it active. Throws on invalid input (callers show the message). */
  createTrip(input: { name: string; start?: string; end?: string }): string
  updateTrip(id: string, patch: { name?: string; start?: string; end?: string }): void
  /** Payments of the trip move to "No trip". Clears activeTrip if it was this one. */
  deleteTrip(id: string): void

  history: History
  /** Applies the payment to the wallet (if tracked), records history with the current rate,
   *  tags it with activeTrip and teaches the trip the currency. Returns drift. */
  recordPaid(input: PaidInput): { drift: boolean; id: string }
  /** Removes the payment and returns its cash. null if not found. */
  undoPaid(id: string): { drift: boolean } | null
  /** Edits note ('' removes), category (null removes) and day (keeps the local time; history re-sorted).
   *  Never touches wallets. false if not found. */
  editPayment(id: string, patch: { note?: string; category?: Category | null; day?: IsoDay }): boolean

  theme: ThemeChoice
  setTheme(choice: ThemeChoice): void

  /** Replace everything (backup import) / wipe everything (Clear all data); both reload state. */
  replaceAll(dataJson: string): { ok: true } | { ok: false; error: string }
  clearAll(): void

  /** Transient centre badge. 'warn' (stays longer) is for anything the user must act on. */
  toast(message: string, tone?: 'ok' | 'warn'): void
}
