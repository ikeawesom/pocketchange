// Frozen engine contract (slice 2). Ported from cash-aid's ENGINE section.
// All money is integer MINOR units of the currency's cash exponent; never floats.

export type DenomType = 'note' | 'coin'

export interface Denomination {
  /** Integer minor units. */
  value: number
  type: DenomType
  /** Display label, e.g. '฿1000', '50¢'. */
  label: string
  /** Hex approximation of the sourced colour name. Functional - never theme-washed. */
  color: string
  /** Fixed ink colour on the chip. */
  ink: 'light' | 'dark'
  /** Optional recognition guidance. */
  hint?: string
}

/**
 * Legal cash rounding of a till total (e.g. AUD to 5c). `step` is in minor units.
 * 'nearest' rounds half UP (a remainder of exactly step/2 goes up).
 */
export interface CashRounding {
  step: number
  rule: 'nearest' | 'up'
}

/** The subset of a currency the engine needs. Test fixtures use only this. */
export interface EngineCurrency {
  code: string
  symbol: string
  /** Cash exponent: digits after the point at display (THB 2, JPY 0, IDR 0). */
  minorUnits: number
  /** Sorted DESCENDING by value, values unique. */
  denominations: Denomination[]
  /** null/absent = no statutory cash rounding. */
  cashRounding?: CashRounding | null
}

/** One line of a combo: `count` pieces of the denomination worth `value`. */
export interface ComboItem {
  value: number
  count: number
}

export interface Combo {
  items: ComboItem[]
  count: number
}

/** Wallet as stored under `pocketchange.wallet.<CODE>`. Missing key = 0. */
export interface Wallet {
  v: 1
  counts: Record<string, number>
  updatedOn?: string
}

export type OptionKind = 'exact' | 'simplest' | 'cleanChange' | 'onlyOption'

export interface PayOption {
  kind: OptionKind
  pay: number
  overpay: number
  handOver: ComboItem[]
  handOverCount: number
  change: ComboItem[]
  changeCount: number
}

export type SolveError =
  | 'INVALID_PRICE'
  | 'UNKNOWN_CURRENCY'
  | 'UNPAYABLE_PRICE'
  | 'INSUFFICIENT_CASH'

export interface SolveResult {
  price: number
  currency: string
  options: PayOption[]
  error: SolveError | null
  /** Set when the price was rounded (unpayable off-grid price, or cash rounding). */
  roundedTo: number | null
  /** true when a wallet was supplied. */
  constrained: boolean
  /** true when the wallet path had to relax the overpay cap. */
  capRelaxed: boolean
}
