// Payment engine. Ported from cash-aid's ENGINE section (behaviour identical).
// Pure and DOM-free. All money is integer minor units.

import { CURRENCIES } from './registry.ts'
import type {
  CashRounding,
  Combo,
  ComboItem,
  Denomination,
  EngineCurrency,
  PayOption,
  SolveResult,
  Wallet,
} from './types.ts'

// cash-aid items also carry the denomination type; kept for identical output.
interface TypedItem extends ComboItem {
  type: Denomination['type']
}

interface TypedCombo extends Combo {
  items: TypedItem[]
}

interface Candidate {
  pay: number
  overpay: number
  handOver: ComboItem[]
  handOverCount: number
  change: ComboItem[] | null
  changeCount: number
}

// 'onlyOption' is emitted by the wallet path when the overpay cap is relaxed.
interface RankedOption extends Candidate {
  kind: string
}

export interface ReachTable {
  minCount: Float64Array
  choice: Int32Array
  width: number
  reducedValues: number[]
  gcd: number
}

// ---------------------------------------------------------------------------
// Internal helpers (not part of the frozen public contract).
// ---------------------------------------------------------------------------

export function gcdPair(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) {
    const t = b
    b = a % b
    a = t
  }
  return a
}

// Integer ceiling division. Mathematically identical to Math.ceil(a / b) for
// non-negative integers, but avoids ever forming a non-integer float such as
// a * 0.2 - kept as integer arithmetic throughout per the "no floats" rule.
export function ceilDiv(a: number, b: number): number {
  return Math.floor((a + b - 1) / b)
}

export function greedyCombo(amount: number, denoms: Denomination[]): TypedCombo | null {
  const sorted = [...denoms].sort((a, b) => b.value - a.value)
  let remaining = amount
  const items: TypedItem[] = []
  for (const d of sorted) {
    if (d.value <= 0) continue
    const c = Math.floor(remaining / d.value)
    if (c > 0) {
      items.push({ value: d.value, type: d.type, count: c })
      remaining -= c * d.value
    }
  }
  if (remaining !== 0) return null
  const count = items.reduce((s, it) => s + it.count, 0)
  items.sort((a, b) => b.value - a.value)
  return { items, count }
}

export function dpCombo(
  denoms: Denomination[],
  reducedAmount: number,
  reducedValues: number[],
): TypedCombo | null {
  const INF = Infinity
  const dp: number[] = new Array(reducedAmount + 1).fill(INF)
  const choice: number[] = new Array(reducedAmount + 1).fill(-1)
  dp[0] = 0
  for (let i = 1; i <= reducedAmount; i++) {
    for (let j = 0; j < reducedValues.length; j++) {
      const v = reducedValues[j]
      if (v > 0 && v <= i && dp[i - v] !== INF && dp[i - v] + 1 < dp[i]) {
        dp[i] = dp[i - v] + 1
        choice[i] = j
      }
    }
  }
  if (dp[reducedAmount] === INF) return null

  const counts: number[] = new Array(denoms.length).fill(0)
  let cur = reducedAmount
  while (cur > 0) {
    const j = choice[cur]
    counts[j]++
    cur -= reducedValues[j]
  }

  const items: TypedItem[] = []
  let totalCount = 0
  for (let j = 0; j < denoms.length; j++) {
    if (counts[j] > 0) {
      items.push({ value: denoms[j].value, type: denoms[j].type, count: counts[j] })
      totalCount += counts[j]
    }
  }
  items.sort((a, b) => b.value - a.value)
  return { items, count: totalCount }
}

// The DP-reduction guard threshold from the contract: if amount/g exceeds
// this, fall back to greedy so a fat-fingered price can never hang the phone.
export const DP_REDUCED_AMOUNT_GUARD = 200000

// The wallet equivalent (Task 16): if walletTotal/g exceeds this, skip the
// bounded reachability DP entirely and fall back to a bounded greedy search.
// Separate from DP_REDUCED_AMOUNT_GUARD on purpose - the bounded table is
// wider (one row per denomination) so it gets its own ceiling.
export const WALLET_REACHABLE_GUARD = 400000

// Greedy fallback that respects per-denomination limits. `limits` is aligned
// index-for-index with `denoms`; Infinity means unlimited.
export function greedyComboBounded(
  amount: number,
  denoms: Denomination[],
  limits?: number[] | null,
): TypedCombo | null {
  const order = denoms.map((_d, i) => i).sort((a, b) => denoms[b].value - denoms[a].value)
  let remaining = amount
  const items: TypedItem[] = []
  let count = 0
  for (const i of order) {
    const v = denoms[i].value
    if (v <= 0) continue
    const lim = limits && limits[i] !== undefined ? limits[i] : Infinity
    const c = Math.min(Math.floor(remaining / v), lim)
    if (c > 0) {
      items.push({ value: v, type: denoms[i].type, count: c })
      remaining -= c * v
      count += c
    }
  }
  if (remaining !== 0) return null
  items.sort((a, b) => b.value - a.value)
  return { items, count }
}

// Rebuild a concrete item list from a reachableSums() table. Returns the same
// { items, count } shape as minCombo, or null when `amount` is off-grid,
// outside the table, or simply unreachable with the wallet's limits.
export function comboFromTable(
  denoms: Denomination[],
  table: ReachTable | null,
  amount: number,
): TypedCombo | null {
  if (!table) return null
  if (!Number.isInteger(amount) || amount < 0) return null
  if (amount % table.gcd !== 0) return null
  let s = amount / table.gcd
  if (s >= table.width) return null
  if (table.minCount[s] === Infinity) return null

  const items: TypedItem[] = []
  let count = 0
  for (let j = denoms.length - 1; j >= 0; j--) {
    const k = table.choice[j * table.width + s]
    if (k > 0) {
      items.push({ value: denoms[j].value, type: denoms[j].type, count: k })
      count += k
      s -= k * table.reducedValues[j]
    }
  }
  items.sort((a, b) => b.value - a.value)
  return { items, count }
}

// ---------------------------------------------------------------------------
// Frozen public contract functions.
// ---------------------------------------------------------------------------

export function gcdAll(values: number[]): number {
  return values.reduce((g, v) => gcdPair(g, v), 0)
}

// `limits` is OPTIONAL and aligned index-for-index with `denoms`. When it is
// null/undefined the function behaves exactly as it always has (unbounded
// supply of every denomination). When it is given, no denomination may be
// used more times than its limit. Either way the item count is minimised.
export function minCombo(
  amount: number,
  denoms: Denomination[],
  limits?: number[] | null,
): TypedCombo | null {
  if (!Number.isInteger(amount) || amount < 0) return null
  if (amount === 0) return { items: [], count: 0 }
  if (!denoms || denoms.length === 0) return null

  const values = denoms.map((d) => d.value)
  const g = gcdAll(values)
  if (g === 0 || amount % g !== 0) return null

  const reducedAmount = amount / g

  // Wallet-bounded path. Kept strictly downstream of the guard checks above
  // so the unbounded path below is untouched.
  if (limits !== null && limits !== undefined) {
    if (reducedAmount > WALLET_REACHABLE_GUARD) {
      return greedyComboBounded(amount, denoms, limits)
    }
    return comboFromTable(denoms, reachableSums(denoms, limits, amount), amount)
  }

  if (reducedAmount > DP_REDUCED_AMOUNT_GUARD) {
    return greedyCombo(amount, denoms)
  }

  const reducedValues = values.map((v) => v / g)
  return dpCombo(denoms, reducedAmount, reducedValues)
}

export function isPayable(amount: number, denoms: Denomination[]): boolean {
  return minCombo(amount, denoms) !== null
}

export function maxOverpay(price: number, denoms: Denomination[]): number {
  const notes = denoms.filter((d) => d.type === 'note')
  const pool = notes.length > 0 ? notes : denoms
  const smallest = pool.reduce((m, d) => Math.min(m, d.value), Infinity)
  return Math.max(smallest, ceilDiv(price, 5)) // ceil(price * 0.2) === ceil(price / 5)
}

export function generateCandidateAmounts(price: number, denoms: Denomination[]): number[] {
  const values = denoms.map((d) => d.value)
  const set = new Set<number>()
  set.add(price)
  for (const d of values) {
    set.add(ceilDiv(price, d) * d)
  }
  for (const c1 of values) {
    set.add(price + c1)
    for (const c2 of values) {
      set.add(price + c1 + c2)
    }
  }
  return Array.from(set)
}

// Contract amendment 2026-09-21 (Defect 2, rounding): find the smallest
// integer >= amount that the given denominations can represent exactly. For
// every currently-known currency this resolves on the first on-grid
// (multiple-of-gcd) try; the step-search beyond that is defensive for a
// hypothetical denomination set with gaps above the gcd floor.
export function findNearestPayable(amount: number, denoms: Denomination[]): number | null {
  const values = denoms.map((d) => d.value)
  const g = gcdAll(values)
  if (g <= 0) return null
  let candidate = amount % g === 0 ? amount : ceilDiv(amount, g) * g
  const MAX_STEPS = 10000
  for (let i = 0; i < MAX_STEPS; i++) {
    if (isPayable(candidate, denoms)) return candidate
    candidate += g
  }
  return null
}

// Contract amendment 2026-09-21 (Defect 1, domination): drop any non-exact
// option that is no-better-in-either and strictly-worse-in-at-least-one of
// {handOverCount, changeCount} compared with another surviving option.
// `exact` is never removed. Because domination is a strict partial order,
// at least one option always survives a non-empty input.
export function removeDominated(options: RankedOption[]): RankedOption[] {
  return options.filter((opt) => {
    if (opt.kind === 'exact') return true
    return !options.some((other) => {
      if (other === opt) return false
      const noWorse =
        other.handOverCount <= opt.handOverCount && other.changeCount <= opt.changeCount
      const strictlyBetter =
        other.handOverCount < opt.handOverCount || other.changeCount < opt.changeCount
      return noWorse && strictlyBetter
    })
  })
}

// Ranking + dedup + domination, factored out of solveAtAmount so the
// wallet-constrained path can reuse the identical tie-break rules. Takes
// bare candidates ({ pay, overpay, handOver, handOverCount, change,
// changeCount }) and returns the final, ordered, pruned options array.
export function rankAndPrune(candidates: Candidate[]): RankedOption[] {
  if (candidates.length === 0) return []

  const exact = candidates.find((c) => c.overpay === 0) || null

  let simplest: Candidate | null = null
  for (const c of candidates) {
    if (!simplest) {
      simplest = c
      continue
    }
    if (c.handOverCount < simplest.handOverCount) {
      simplest = c
    } else if (c.handOverCount === simplest.handOverCount) {
      if (c.overpay < simplest.overpay) {
        simplest = c
      } else if (c.overpay === simplest.overpay) {
        if (c.changeCount < simplest.changeCount) simplest = c
      }
    }
  }

  let cleanChange: Candidate | null = null
  for (const c of candidates) {
    if (c.overpay <= 0) continue
    if (!cleanChange) {
      cleanChange = c
      continue
    }
    if (c.changeCount < cleanChange.changeCount) {
      cleanChange = c
    } else if (c.changeCount === cleanChange.changeCount) {
      if (c.handOverCount < cleanChange.handOverCount) {
        cleanChange = c
      } else if (c.handOverCount === cleanChange.handOverCount) {
        if (c.overpay < cleanChange.overpay) cleanChange = c
      }
    }
  }

  const ordered = [
    exact ? { kind: 'exact', ...exact } : null,
    simplest ? { kind: 'simplest', ...simplest } : null,
    cleanChange ? { kind: 'cleanChange', ...cleanChange } : null,
  ].filter((o): o is RankedOption => Boolean(o))

  const seenPay = new Set<number>()
  const deduped: RankedOption[] = []
  for (const opt of ordered) {
    if (seenPay.has(opt.pay)) continue
    seenPay.add(opt.pay)
    deduped.push(opt)
  }

  return removeDominated(deduped)
}

// Runs the full candidate generation + ranking + dedup + domination pipeline
// for one concrete target amount. Returns the final options array, empty if
// the target amount cannot be paid at all within the maxOverpay bound.
export function solveAtAmount(targetAmount: number, denoms: Denomination[]): RankedOption[] {
  const maxOver = maxOverpay(targetAmount, denoms)
  const candidateAmounts = generateCandidateAmounts(targetAmount, denoms)

  const candidates: Candidate[] = []
  for (const pay of candidateAmounts) {
    if (pay < targetAmount) continue
    const overpay = pay - targetAmount
    if (overpay > maxOver) continue

    const handOverCombo = minCombo(pay, denoms)
    if (!handOverCombo) continue

    const changeCombo = minCombo(overpay, denoms)
    if (!changeCombo) continue

    candidates.push({
      pay,
      overpay,
      handOver: handOverCombo.items,
      handOverCount: handOverCombo.count,
      change: changeCombo.items,
      changeCount: changeCombo.count,
    })
  }

  return rankAndPrune(candidates)
}

// ---------------------------------------------------------------------------
// Wallet-constrained solving (Task 16).
//
// Wallet shape (also the localStorage shape under 'pocketchange.wallet.<CODE>'):
//   { v: 1, counts: { "<minorValue>": <non-negative integer>, ... },
//     updatedOn: 'YYYY-MM-DD' }
// A missing key means 0. A null/undefined wallet means UNBOUNDED, i.e. the
// original behaviour, and routes to the untouched code path above.
//
// THE INVARIANT THAT MAKES THIS CORRECT: the hand-over side is bounded by the
// wallet, the CHANGE side is not. Change comes out of the shop's till, which
// is effectively infinite, so every change combo is computed with the
// UNBOUNDED minCombo. Bounding it would make the app refuse payments that
// work perfectly well in real life.
// ---------------------------------------------------------------------------

export function walletTotal(
  wallet: Wallet | null | undefined,
  denoms: Denomination[] | null | undefined,
): number {
  if (!wallet || !wallet.counts || !denoms) return 0
  let total = 0
  for (const d of denoms) {
    const c: unknown = wallet.counts[String(d.value)]
    if (Number.isInteger(c) && (c as number) > 0) total += (c as number) * d.value
  }
  return total
}

export function walletLimits(
  wallet: Wallet | null | undefined,
  denoms: Denomination[] | null | undefined,
): number[] {
  if (!denoms) return []
  if (wallet === null || wallet === undefined) return denoms.map(() => Infinity)
  const counts: Record<string, unknown> = wallet.counts || {}
  return denoms.map((d) => {
    const c = counts[String(d.value)]
    return Number.isInteger(c) && (c as number) > 0 ? (c as number) : 0
  })
}

// Bounded reachability DP over the wallet. Indices are gcd-REDUCED sums, so
// the table stays small (THB's gcd is 25 satang, so a b20,000 wallet is only
// 80,000 cells wide). `maxSum` is in minor units.
//
// Returns { minCount, choice, width, reducedValues, gcd } where minCount[s]
// is the fewest items needed to make reduced-sum s exactly (Infinity when
// unreachable) and choice[j * width + s] is how many of denoms[j] that
// optimum uses, counting only denoms[0..j] - which is what lets
// comboFromTable() walk the layers back down and rebuild the item list.
export function reachableSums(
  denoms: Denomination[] | null | undefined,
  limits: number[] | null | undefined,
  maxSum: number,
): ReachTable | null {
  if (!denoms || denoms.length === 0) return null
  if (!Number.isFinite(maxSum) || maxSum < 0) return null

  const values = denoms.map((d) => d.value)
  const g = gcdAll(values)
  if (g <= 0) return null

  const width = Math.floor(maxSum / g) + 1
  const n = denoms.length
  const reducedValues = values.map((v) => v / g)

  const minCount = new Float64Array(width).fill(Infinity)
  const choice = new Int32Array(n * width)
  minCount[0] = 0

  for (let j = 0; j < n; j++) {
    const v = reducedValues[j]
    const lim = limits && limits[j] !== undefined ? limits[j] : Infinity
    if (!(v > 0) || !(lim > 0)) continue // choice stays 0 for this layer
    const base = j * width
    for (let s = v; s < width; s++) {
      const prev = s - v
      if (minCount[prev] === Infinity) continue
      if (choice[base + prev] >= lim) continue
      if (minCount[prev] + 1 < minCount[s]) {
        minCount[s] = minCount[prev] + 1
        choice[base + s] = choice[base + prev] + 1
      }
    }
  }

  return { minCount, choice, width, reducedValues, gcd: g }
}

// Pass 1: rank every wallet-reachable sum inside the normal overpay cap
// exactly the way the unbounded solver ranks its candidates.
export function walletPass1(
  target: number,
  denoms: Denomination[],
  table: ReachTable,
  total: number,
): RankedOption[] {
  const g = table.gcd
  const maxOver = maxOverpay(target, denoms)
  const hi = Math.min(target + maxOver, total)

  // One UNBOUNDED min-count table for the change side, built once for the
  // whole overpay range. Passing `null` limits is the point: the change comes
  // out of the shop's till, which is effectively infinite. Ranking only needs
  // changeCount, so the concrete change items are materialised afterwards for
  // the two or three options that actually survive.
  const tillTable = reachableSums(denoms, null, maxOver)
  if (!tillTable) return []

  const candidates: Candidate[] = []
  for (let s = ceilDiv(target, g), end = Math.floor(hi / g); s <= end; s++) {
    if (table.minCount[s] === Infinity) continue
    const pay = s * g
    const overpay = pay - target
    if (overpay % tillTable.gcd !== 0) continue
    const changeCount = tillTable.minCount[overpay / tillTable.gcd]
    if (changeCount === Infinity) continue
    const handOverCombo = comboFromTable(denoms, table, pay)
    if (!handOverCombo) continue
    candidates.push({
      pay,
      overpay,
      handOver: handOverCombo.items,
      handOverCount: handOverCombo.count,
      change: null,
      changeCount,
    })
  }

  const options = rankAndPrune(candidates)
  for (const opt of options) {
    const changeCombo = minCombo(opt.overpay, denoms) // unbounded, as above
    opt.change = changeCombo ? changeCombo.items : []
  }
  return options
}

// Pass 2: the overpay cap is relaxed because nothing inside it was reachable.
// Emit exactly ONE option - the smallest reachable sum >= target, which the
// DP already makes with the fewest items. Never `exact`: an overpay of 0 sits
// inside every cap, so pass 1 would have found it.
export function walletPass2(
  target: number,
  denoms: Denomination[],
  table: ReachTable,
  total: number,
): RankedOption[] {
  const g = table.gcd
  for (let s = ceilDiv(target, g), end = Math.floor(total / g); s <= end; s++) {
    if (table.minCount[s] === Infinity) continue
    const pay = s * g
    const handOverCombo = comboFromTable(denoms, table, pay)
    if (!handOverCombo) continue
    const changeCombo = minCombo(pay - target, denoms) // unbounded, as above
    if (!changeCombo) continue
    return [
      {
        kind: 'onlyOption',
        pay,
        overpay: pay - target,
        handOver: handOverCombo.items,
        handOverCount: handOverCombo.count,
        change: changeCombo.items,
        changeCount: changeCombo.count,
      },
    ]
  }
  return []
}

export function anyReachableAtLeast(table: ReachTable, amount: number): boolean {
  for (let s = ceilDiv(amount, table.gcd); s < table.width; s++) {
    if (table.minCount[s] !== Infinity) return true
  }
  return false
}

// Performance fallback for a wallet too fat to tabulate: bounded greedy,
// largest denomination first, for any payable sum >= price.
export function walletGreedySolve(
  price: number,
  currencyCode: string,
  denoms: Denomination[],
  limits: number[],
  _total: number,
): SolveResult {
  const order = denoms.map((_d, i) => i).sort((a, b) => denoms[b].value - denoms[a].value)
  const used: number[] = new Array(denoms.length).fill(0)
  let sum = 0

  for (const i of order) {
    const v = denoms[i].value
    if (v <= 0) continue
    const lim = limits[i] === undefined ? Infinity : limits[i]
    const take = Math.max(0, Math.min(Math.floor((price - sum) / v), lim))
    if (take > 0) {
      used[i] = take
      sum += take * v
    }
  }
  // Still short of the price: top up with the smallest notes/coins still held.
  for (let k = order.length - 1; k >= 0 && sum < price; k--) {
    const i = order[k]
    const v = denoms[i].value
    if (v <= 0) continue
    const lim = limits[i] === undefined ? Infinity : limits[i]
    while (used[i] < lim && sum < price) {
      used[i]++
      sum += v
    }
  }

  const bail = (error: 'INSUFFICIENT_CASH' | 'UNPAYABLE_PRICE'): SolveResult => ({
    price,
    currency: currencyCode,
    options: [],
    error,
    roundedTo: null,
    constrained: true,
    capRelaxed: false,
  })
  if (sum < price) return bail('INSUFFICIENT_CASH')

  const changeCombo = minCombo(sum - price, denoms) // unbounded
  if (!changeCombo) return bail('UNPAYABLE_PRICE')

  const items: TypedItem[] = []
  let count = 0
  for (let i = 0; i < denoms.length; i++) {
    if (used[i] > 0) {
      items.push({ value: denoms[i].value, type: denoms[i].type, count: used[i] })
      count += used[i]
    }
  }
  items.sort((a, b) => b.value - a.value)

  // Keep the invariant the two-pass path establishes: kind 'onlyOption'
  // means, and only means, that the overpay cap had to be relaxed.
  const overpay = sum - price
  const relaxed = overpay > maxOverpay(price, denoms)
  const option: RankedOption = {
    kind: overpay === 0 ? 'exact' : relaxed ? 'onlyOption' : 'simplest',
    pay: sum,
    overpay,
    handOver: items,
    handOverCount: count,
    change: changeCombo.items,
    changeCount: changeCombo.count,
  }
  return {
    price,
    currency: currencyCode,
    options: [option as PayOption],
    error: null,
    roundedTo: null,
    constrained: true,
    capRelaxed: relaxed,
  }
}

export function solveWithWallet(
  price: number,
  currencyCode: string,
  currency: EngineCurrency,
  wallet: Wallet | null | undefined,
): SolveResult {
  const denoms = currency.denominations
  const limits = walletLimits(wallet, denoms)
  const total = walletTotal(wallet, denoms)

  const bail = (error: 'INSUFFICIENT_CASH' | 'UNPAYABLE_PRICE'): SolveResult => ({
    price,
    currency: currencyCode,
    options: [],
    error,
    roundedTo: null,
    constrained: true,
    capRelaxed: false,
  })

  if (total < price) return bail('INSUFFICIENT_CASH')

  const g = gcdAll(denoms.map((d) => d.value))
  if (g <= 0) return bail('UNPAYABLE_PRICE')
  if (total / g > WALLET_REACHABLE_GUARD) {
    return walletGreedySolve(price, currencyCode, denoms, limits, total)
  }

  const table = reachableSums(denoms, limits, total)
  if (!table) return bail('UNPAYABLE_PRICE')

  function attempt(target: number): { options: RankedOption[]; capRelaxed: boolean } | null {
    const pass1 = walletPass1(target, denoms, table!, total)
    if (pass1.length > 0) return { options: pass1, capRelaxed: false }
    const pass2 = walletPass2(target, denoms, table!, total)
    if (pass2.length > 0) return { options: pass2, capRelaxed: true }
    return null
  }

  let r = attempt(price)
  if (r) {
    return {
      price,
      currency: currencyCode,
      options: r.options as PayOption[],
      error: null,
      roundedTo: null,
      constrained: true,
      capRelaxed: r.capRelaxed,
    }
  }

  // Same round-up-on-unpayable behaviour as the unbounded path: an off-grid
  // price leaves an off-grid overpay, which has no change combo, so nothing
  // survives either pass until the price itself is rounded up.
  const rounded = findNearestPayable(price, denoms)
  if (rounded !== null && rounded !== price) {
    r = attempt(rounded)
    if (r) {
      return {
        price,
        currency: currencyCode,
        options: r.options as PayOption[],
        error: null,
        roundedTo: rounded,
        constrained: true,
        capRelaxed: r.capRelaxed,
      }
    }
  }

  return bail(anyReachableAtLeast(table, price) ? 'UNPAYABLE_PRICE' : 'INSUFFICIENT_CASH')
}

// Pure. Subtracts the handed-over items and adds the change items, never
// mutating the input wallet. Counts clamp at zero rather than going negative;
// `drift` reports that a clamp fired, i.e. the wallet claimed less cash than
// was actually handed over. `updatedOn` is deliberately left untouched - the
// caller owns it.
export function applyPayment(
  wallet: Wallet | null | undefined,
  handOverItems: ComboItem[] | null | undefined,
  changeItems: ComboItem[] | null | undefined,
): { wallet: Wallet; drift: boolean } {
  const src: Record<string, number> = (wallet && wallet.counts) || {}
  const counts: Record<string, number> = {}
  for (const k in src) {
    if (Object.prototype.hasOwnProperty.call(src, k)) counts[k] = src[k]
  }

  let drift = false
  for (const it of handOverItems || []) {
    const k = String(it.value)
    const cur = Number.isInteger(counts[k]) ? counts[k] : 0
    const next = cur - it.count
    if (next < 0) {
      drift = true
      counts[k] = 0
    } else {
      counts[k] = next
    }
  }
  for (const it of changeItems || []) {
    const k = String(it.value)
    const cur = Number.isInteger(counts[k]) ? counts[k] : 0
    counts[k] = cur + it.count
  }

  const next: Wallet = { v: ((wallet && wallet.v) || 1) as 1, counts }
  if (wallet && wallet.updatedOn !== undefined) next.updatedOn = wallet.updatedOn
  return { wallet: next, drift }
}

// Models what a money changer actually hands over, NOT the engine's
// minimiser: roughly 85% of the value in the largest note, then the next note
// down for immediate spending, then whatever closes the rest. NOTES ONLY -
// a changer never pays out in coins.
//
// The returned counts always total EXACTLY a note-reachable amount; when the
// converted amount is not reachable with notes alone the target is rounded
// DOWN, so the wallet can never claim cash she is not holding.
export function proposeChangerMix(
  homeAmount: number,
  rate: number,
  denoms: Denomination[],
): Record<string, number> {
  const counts: Record<string, number> = {}
  if (!denoms || !Number.isFinite(homeAmount) || !Number.isFinite(rate)) return counts
  if (homeAmount <= 0 || rate <= 0) return counts

  const notes = denoms.filter((d) => d.type === 'note').sort((a, b) => b.value - a.value)
  if (notes.length === 0) return counts

  // THE ONE float allowed in here: convert home amount -> minor units ONCE,
  // floor it to an integer, and do every subsequent calculation in integer
  // minor units.
  const owner = Object.keys(CURRENCIES)
    .map((k) => CURRENCIES[k])
    .find((c) => c.denominations === denoms)
  const exponent = owner ? owner.minorUnits : 2
  const target = Math.floor(homeAmount * rate * Math.pow(10, exponent))
  if (target <= 0) return counts

  const n = notes.length
  const g = gcdAll(notes.map((d) => d.value))
  if (g <= 0) return counts
  const width = Math.floor(target / g) + 1
  if (width > 2000000) return counts // absurd input: refuse rather than hang

  // Suffix reachability: reach[j][s] === "notes j..n-1 can make reduced-sum s
  // exactly". Used to back off a policy count whenever it would strand a
  // remainder the smaller notes cannot close.
  const reach: Uint8Array[] = []
  for (let j = 0; j <= n; j++) reach.push(new Uint8Array(width))
  reach[n][0] = 1
  for (let j = n - 1; j >= 0; j--) {
    const v = notes[j].value / g
    const cur = reach[j]
    const nxt = reach[j + 1]
    for (let s = 0; s < width; s++) {
      if (nxt[s]) {
        cur[s] = 1
        continue
      }
      if (s >= v && cur[s - v]) cur[s] = 1
    }
  }

  // Round the target DOWN to the largest note-reachable amount.
  let rem = Math.floor(target / g)
  while (rem > 0 && !reach[0][rem]) rem--
  if (rem === 0) return counts
  const totalReduced = rem

  // Policy shares, as integer percentages of the whole: 85% in the largest
  // note, up to 10% in the next one down, then take as many as fit of each
  // remaining note so the small ones only ever close the tail.
  const SHARE_PCT = [85, 10]

  for (let j = 0; j < n; j++) {
    const v = notes[j].value / g
    const fits = Math.floor(rem / v)
    let want =
      j < SHARE_PCT.length
        ? Math.min(fits, Math.floor((totalReduced * SHARE_PCT[j]) / (100 * v)))
        : fits
    while (want > 0 && !reach[j + 1][rem - want * v]) want--
    if (want > 0) {
      counts[String(notes[j].value)] = want
      rem -= want * v
    }
  }

  return counts
}

/**
 * Round a till total by a statutory cash-rounding rule. 'nearest' rounds half
 * up; 'up' always rounds up. Null/absent rule returns the price unchanged.
 */
export function applyCashRounding(price: number, rule: CashRounding | null | undefined): number {
  if (!rule || rule.step <= 1) return price
  const rem = price % rule.step
  if (rem === 0) return price
  if (rule.rule === 'up' || rem * 2 >= rule.step) return price - rem + rule.step
  return price - rem
}

export function solve(
  price: number,
  currencyCode: string,
  wallet?: Wallet | null,
): SolveResult {
  const constrained = wallet !== null && wallet !== undefined

  if (!Number.isInteger(price) || Number.isNaN(price) || price < 0) {
    return {
      price,
      currency: currencyCode,
      options: [],
      error: 'INVALID_PRICE',
      roundedTo: null,
      constrained,
      capRelaxed: false,
    }
  }

  const currency = CURRENCIES[currencyCode]
  if (!currency) {
    return {
      price,
      currency: currencyCode,
      options: [],
      error: 'UNKNOWN_CURRENCY',
      roundedTo: null,
      constrained,
      capRelaxed: false,
    }
  }

  if (price === 0) {
    return {
      price: 0,
      currency: currencyCode,
      options: [
        {
          kind: 'exact',
          pay: 0,
          overpay: 0,
          handOver: [],
          handOverCount: 0,
          change: [],
          changeCount: 0,
        },
      ],
      error: null,
      roundedTo: null,
      constrained,
      capRelaxed: false,
    }
  }

  // Statutory cash rounding (e.g. AUD to 5c): the till total itself changes,
  // so solve for the rounded total and report it via roundedTo. A no-op for
  // currencies without a rule, which keeps THB byte-identical to cash-aid.
  const cashRounded = applyCashRounding(price, currency.cashRounding)
  if (cashRounded !== price) {
    const inner = solve(cashRounded, currencyCode, wallet)
    return { ...inner, price, roundedTo: inner.roundedTo ?? cashRounded }
  }

  if (constrained) return solveWithWallet(price, currencyCode, currency, wallet)

  const denoms = currency.denominations

  const directOptions = solveAtAmount(price, denoms)
  if (directOptions.length > 0) {
    return {
      price,
      currency: currencyCode,
      options: directOptions as PayOption[],
      error: null,
      roundedTo: null,
      constrained: false,
      capRelaxed: false,
    }
  }

  // Defect 2 fix: the typed price isn't payable exactly (e.g. it isn't a
  // multiple of the currency's smallest coin). Round UP to the nearest
  // amount that is, and solve for that instead of returning nothing - never
  // round down, she must never be told to underpay.
  const rounded = findNearestPayable(price, denoms)
  if (rounded !== null && rounded !== price) {
    const roundedOptions = solveAtAmount(rounded, denoms)
    if (roundedOptions.length > 0) {
      return {
        price,
        currency: currencyCode,
        options: roundedOptions as PayOption[],
        error: null,
        roundedTo: rounded,
        constrained: false,
        capRelaxed: false,
      }
    }
  }

  return {
    price,
    currency: currencyCode,
    options: [],
    error: 'UNPAYABLE_PRICE',
    roundedTo: null,
    constrained: false,
    capRelaxed: false,
  }
}

export function formatMoney(amountMinor: number, currencyCode: string): string {
  const currency = CURRENCIES[currencyCode]
  if (!currency) return String(amountMinor)

  const exponent = currency.minorUnits
  const symbol = currency.symbol
  const sign = amountMinor < 0 ? '-' : ''
  const abs = Math.abs(amountMinor)

  if (exponent === 0) {
    return `${sign}${symbol}${abs}`
  }

  const divisor = Math.pow(10, exponent)
  const major = Math.floor(abs / divisor)
  const minor = abs % divisor

  if (minor === 0) {
    return `${sign}${symbol}${major}`
  }

  const minorStr = String(minor).padStart(exponent, '0')
  return `${sign}${symbol}${major}.${minorStr}`
}
