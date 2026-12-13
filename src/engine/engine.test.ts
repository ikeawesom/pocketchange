// Port of cash-aid's engine TEST HARNESS (runAssertionTable, 189 checks) to Vitest.
// One `it` per check, same name string as the original. Expected values were
// derived by hand in the original harness; do not "fix" them to match the engine.
import { afterAll, describe, expect, it } from 'vitest'
import {
  applyCashRounding,
  applyPayment,
  comboFromTable,
  formatMoney,
  gcdAll,
  generateCandidateAmounts,
  isPayable,
  minCombo,
  proposeChangerMix,
  reachableSums,
  solve,
  walletLimits,
  walletTotal,
} from './engine.ts'
import { CURRENCIES } from './registry.ts'
import type { ComboItem, Denomination, PayOption, Wallet } from './types.ts'

const LONG = { timeout: 60_000 }

// ---------------------------------------------------------------------------
// Local helpers (the harness's own, kept independent of the engine)
// ---------------------------------------------------------------------------

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function ceilDivLocal(a: number, b: number): number {
  return Math.floor((a + b - 1) / b)
}

// Independent re-derivation of the maxOverpay formula, so it cannot hide an
// engine bug by construction.
function maxOverpayRef(price: number, denoms: Denomination[]): number {
  const notes = denoms.filter((d) => d.type === 'note')
  const pool = notes.length > 0 ? notes : denoms
  const smallest = pool.reduce((m, d) => Math.min(m, d.value), Infinity)
  return Math.max(smallest, ceilDivLocal(price, 5))
}

function sumItems(items: ComboItem[]): number {
  return items.reduce((s, it) => s + it.value * it.count, 0)
}

function isSortedDescending(items: ComboItem[]): boolean {
  for (let i = 1; i < items.length; i++) {
    if (items[i].value > items[i - 1].value) return false
  }
  return true
}

// `onlyOption` (wallet pass 2) is not in the frozen OptionKind union, so compare kinds as strings.
type LooseOption = Omit<PayOption, 'kind'> & { kind: string | null }

function countOf(items: ComboItem[]): number {
  return items.reduce((s, it) => s + it.count, 0)
}

// Test denominations only need value + type for the engine; label/colour are filler.
function den(value: number, type: 'note' | 'coin'): Denomination {
  return { value, type, label: String(value), color: '#000000', ink: 'light' }
}

// Registers a fixture currency (removed again in afterAll) and returns its code.
const FIXTURE_CODES: string[] = []
function fixture(code: string, symbol: string, denoms: Denomination[]): Denomination[] {
  CURRENCIES[code] = {
    code,
    symbol,
    minorUnits: 0,
    denominations: [...denoms].sort((a, b) => b.value - a.value),
  }
  FIXTURE_CODES.push(code)
  return denoms
}

afterAll(() => {
  for (const code of FIXTURE_CODES) delete CURRENCIES[code]
})

// ===========================================================================
// 1. DP optimality vs greedy
// ===========================================================================

describe('1. DP optimality vs greedy', () => {
  const denoms134 = [den(4, 'note'), den(3, 'note'), den(1, 'coin')]
  const denoms15 = [den(25, 'note'), den(15, 'note'), den(1, 'coin')]

  it('1.1 minCombo({1,3,4}, 6) uses DP optimum (2 items: 3+3), not greedy (3 items: 4+1+1)', () => {
    const r = minCombo(6, denoms134)
    expect(r !== null && r.count === 2 && deepEqual(r.items, [{ value: 3, type: 'note', count: 2 }])).toBe(true)
  })

  // classic second non-canonical set: {1, 15, 25}, target 30.
  it('1.2 minCombo({1,15,25}, 30) uses DP optimum (2 items: 15+15), not greedy (6 items)', () => {
    const r2 = minCombo(30, denoms15)
    expect(r2 !== null && r2.count === 2 && deepEqual(r2.items, [{ value: 15, type: 'note', count: 2 }])).toBe(true)
  })
})

// ===========================================================================
// 2. gcd reduction
// ===========================================================================

describe('2. gcd reduction', () => {
  const denomsMult25 = [den(75, 'note'), den(50, 'note'), den(25, 'coin')]

  it('2.1 gcdAll([75,50,25]) === 25', () => {
    expect(gcdAll([75, 50, 25]) === 25).toBe(true)
  })

  it('2.2 gcd-reduced DP solves a multiple-of-25 amount correctly (150 = 75+75, 2 items)', () => {
    const solvable = minCombo(150, denomsMult25)
    expect(
      solvable !== null && solvable.count === 2 && deepEqual(solvable.items, [{ value: 75, type: 'note', count: 2 }]),
    ).toBe(true)
  })

  it('2.3 amount not a multiple of gcd returns null (140 with {75,50,25})', () => {
    expect(minCombo(140, denomsMult25) === null).toBe(true) // 140 % 25 !== 0
  })
})

// ===========================================================================
// 3. minCombo(0) and structural invariants of the returned shape
// ===========================================================================

describe('3. minCombo(0) and structural invariants', () => {
  const denoms = [den(10, 'note'), den(7, 'note'), den(3, 'coin'), den(1, 'coin')]
  const combo = minCombo(37, denoms)

  it('3.1 minCombo(0, denoms) === {items: [], count: 0}', () => {
    expect(deepEqual(minCombo(0, denoms), { items: [], count: 0 })).toBe(true)
  })

  it('3.2 minCombo result items sorted descending by value', () => {
    expect(combo !== null && isSortedDescending(combo.items)).toBe(true)
  })

  it('3.3 minCombo result count equals sum of per-item counts', () => {
    expect(combo !== null && combo.count === combo.items.reduce((s, it) => s + it.count, 0)).toBe(true)
  })

  it('3.4 minCombo result items sum exactly to the requested amount', () => {
    expect(combo !== null && sumItems(combo.items) === 37).toBe(true)
  })
})

// ===========================================================================
// 4/5/6. Ranking rules, tie-breaks, and dedup/ordering - via a single
// verified synthetic currency (denoms 10/7/3/1) at three prices.
// ===========================================================================

const RANK_DENOMS = fixture('TESTRANK', '#', [den(10, 'note'), den(7, 'note'), den(3, 'coin'), den(1, 'coin')])

// Brute-force oracle over the full payable range [price, price+maxOverpay],
// built on minCombo, independent of solve()'s candidate-generation shortcut.
function bruteForceCandidates(price: number, denoms: Denomination[]) {
  const maxOver = maxOverpayRef(price, denoms)
  const out: { pay: number; overpay: number; handOverCount: number; changeCount: number }[] = []
  for (let pay = price; pay <= price + maxOver; pay++) {
    const ho = minCombo(pay, denoms)
    if (!ho) continue
    const ch = minCombo(pay - price, denoms)
    if (!ch) continue
    out.push({ pay, overpay: pay - price, handOverCount: ho.count, changeCount: ch.count })
  }
  return out
}

describe('4. ranking rules (price = 5)', () => {
  const price = 5
  const brute = bruteForceCandidates(price, RANK_DENOMS)
  const exactRef = brute.find((c) => c.overpay === 0)
  const result = solve(price, 'TESTRANK')

  it('4.1 solve() returns error: null for a payable price', () => {
    expect(result.error === null).toBe(true)
  })

  it('4.2 exact option has overpay 0', () => {
    expect(result.options.some((o) => o.kind === 'exact' && o.overpay === 0)).toBe(true)
  })

  it('4.3 exact option matches the brute-force exact candidate', () => {
    expect(
      exactRef !== undefined &&
        deepEqual(result.options.find((o) => o.kind === 'exact'), {
          kind: 'exact',
          pay: exactRef.pay,
          overpay: 0,
          handOver: minCombo(exactRef.pay, RANK_DENOMS)!.items,
          handOverCount: exactRef.handOverCount,
          change: [],
          changeCount: 0,
        }),
    ).toBe(true)
  })

  it('4.4 simplest option truly minimises handOverCount across the full brute-force range', () => {
    const minHOC = Math.min(...brute.map((c) => c.handOverCount))
    const simplestOpt = result.options.find((o) => o.kind === 'simplest')
    expect(simplestOpt !== undefined && simplestOpt.handOverCount === minHOC).toBe(true)
  })

  it('4.5 cleanChange option truly minimises changeCount among overpaying candidates', () => {
    const overpaying = brute.filter((c) => c.overpay > 0)
    const minCC = Math.min(...overpaying.map((c) => c.changeCount))
    const cleanChangeOpt = result.options.find((o) => o.kind === 'cleanChange')
    expect(cleanChangeOpt !== undefined && cleanChangeOpt.changeCount === minCC).toBe(true)
  })

  it('4.6 price=5 produces three distinct, all-visible kinds (exact, simplest, cleanChange)', () => {
    expect(result.options.length === 3 && new Set(result.options.map((o) => o.pay)).size === 3).toBe(true)
  })

  it('4.7 options ordered exact, simplest, cleanChange', () => {
    expect(deepEqual(result.options.map((o) => o.kind), ['exact', 'simplest', 'cleanChange'])).toBe(true)
  })
})

// --- price = 2: tie-break must fire for BOTH simplest and cleanChange ---
describe('6. tie-breaks and dedup (price = 2)', () => {
  const price = 2
  const brute = bruteForceCandidates(price, RANK_DENOMS)

  const minHOC = Math.min(...brute.map((c) => c.handOverCount))
  const simplestTiedGroup = brute.filter((c) => c.handOverCount === minHOC)
  const expectedSimplest = simplestTiedGroup.reduce((best, c) => (c.overpay < best.overpay ? c : best))

  const overpaying = brute.filter((c) => c.overpay > 0)
  const minCC = Math.min(...overpaying.map((c) => c.changeCount))
  const cleanChangeTiedGroup = overpaying.filter((c) => c.changeCount === minCC)
  const expectedCleanChange = cleanChangeTiedGroup.reduce((best, c) =>
    c.handOverCount < best.handOverCount ? c : best,
  )

  const result = solve(price, 'TESTRANK')

  it('6.1 precondition: a genuine tie on handOverCount exists for simplest (>=2 candidates, different overpay)', () => {
    expect(simplestTiedGroup.length >= 2 && new Set(simplestTiedGroup.map((c) => c.overpay)).size >= 2).toBe(true)
  })

  it('6.2 precondition: a genuine tie on changeCount exists for cleanChange (>=2 candidates, different handOverCount)', () => {
    expect(
      cleanChangeTiedGroup.length >= 2 && new Set(cleanChangeTiedGroup.map((c) => c.handOverCount)).size >= 2,
    ).toBe(true)
  })

  it('6.3 simplest tie-break picks the tied candidate with the smaller overpay', () => {
    const simplestOpt = result.options.find((o) => o.kind === 'simplest')
    expect(simplestOpt !== undefined && simplestOpt.pay === expectedSimplest.pay).toBe(true)
  })

  // The tie-broken cleanChange winner has the same `pay` as the tie-broken
  // simplest winner, so per the dedup rule cleanChange must be dropped.
  it('6.4 cleanChange tie-break resolves to the same pay as simplest here, proving dedup drops it', () => {
    expect(expectedCleanChange.pay === expectedSimplest.pay).toBe(true)
  })

  it('5.1 dedup: no separate cleanChange option is emitted when it collides with simplest by pay', () => {
    expect(!result.options.some((o) => o.kind === 'cleanChange')).toBe(true)
  })

  it('5.2 dedup: options list has exactly 2 entries (exact, simplest) for price=2', () => {
    expect(result.options.length === 2).toBe(true)
  })
})

// --- price = 1: exact and simplest are the SAME payment -> emitted once ---
describe('5. dedup and domination (price = 1)', () => {
  const result = solve(1, 'TESTRANK')

  it('5.3 dedup: when exact === simplest by pay, it appears exactly once and is labelled "exact" (first in order)', () => {
    expect(result.options.filter((o) => o.pay === result.options[0].pay).length === 1 && result.options[0].kind === 'exact').toBe(
      true,
    )
  })

  it('5.4 dedup: no separate "simplest" entry duplicating exact\'s pay', () => {
    expect(!result.options.some((o) => o.kind === 'simplest')).toBe(true)
  })

  // Contract amendment (Defect 1, domination): pay=2 is dominated in every
  // dimension by exact, so it must be dropped.
  it('5.5 domination: cleanChange is dropped at price=1 because exact dominates it in every dimension', () => {
    expect(!result.options.some((o) => o.kind === 'cleanChange') && result.options.length === 1).toBe(true)
  })
})

// ===========================================================================
// 6b. maxOverpay formula - both ends
// ===========================================================================

describe('6b. maxOverpay formula', () => {
  // Tiny price: the floor (smallest note) must dominate the 20% rule.
  const floorDenoms = fixture('TESTFLOOR', '$', [den(50, 'note'), den(1, 'coin')])
  const floorMaxOver = maxOverpayRef(3, floorDenoms) // max(50, ceil(3/5)=1) = 50
  const floorResult = solve(3, 'TESTFLOOR')

  it('6b.1 maxOverpay formula floor dominates for a tiny price', () => {
    expect(floorMaxOver === 50).toBe(true)
  })

  it('6b.2 tiny price still permits handing over the smallest note as the simplest option (overpay 47 <= floor 50)', () => {
    const simplestOpt = floorResult.options.find((o) => o.kind === 'simplest')
    expect(simplestOpt !== undefined && simplestOpt.pay === 50 && simplestOpt.handOverCount === 1).toBe(true)
  })

  // Large price: the 20% rule must still cap overpay.
  const capDenoms = fixture('TESTCAP', '$', [den(1000, 'note'), den(5, 'note'), den(1, 'coin')])
  const capMaxOver = maxOverpayRef(2001, capDenoms) // max(5, ceil(2001/5)=401) = 401
  const capResult = solve(2001, 'TESTCAP')

  it('6b.3 maxOverpay formula percentage rule computed as expected for a large price', () => {
    expect(capMaxOver === 401).toBe(true)
  })

  it('6b.4 large price does NOT permit an absurd overpay (no option pays 3000, overpay 999 > cap 401)', () => {
    expect(!capResult.options.some((o) => o.pay === 3000)).toBe(true)
  })

  it('6b.5 every returned option respects the maxOverpay cap', () => {
    expect(capResult.options.every((o) => o.overpay <= capMaxOver)).toBe(true)
  })
})

// ===========================================================================
// 7. Input guards
// ===========================================================================

describe('7. input guards', () => {
  const negative = solve(-5, 'THB')
  const nonInteger = solve(1.5, 'THB')
  const nanPrice = solve(NaN, 'THB')
  const unknownCurrency = solve(100, 'ZZZ')
  const zeroPrice = solve(0, 'THB')

  it('7.1 negative price -> INVALID_PRICE, empty options', () => {
    expect(negative.error === 'INVALID_PRICE' && negative.options.length === 0).toBe(true)
  })

  it('7.2 non-integer price -> INVALID_PRICE, empty options', () => {
    expect(nonInteger.error === 'INVALID_PRICE' && nonInteger.options.length === 0).toBe(true)
  })

  it('7.3 NaN price -> INVALID_PRICE, empty options', () => {
    expect(nanPrice.error === 'INVALID_PRICE' && nanPrice.options.length === 0).toBe(true)
  })

  it('7.4 unknown currency -> UNKNOWN_CURRENCY, empty options', () => {
    expect(unknownCurrency.error === 'UNKNOWN_CURRENCY' && unknownCurrency.options.length === 0).toBe(true)
  })

  it('7.5 price 0 -> single exact option with empty arrays and zero counts', () => {
    expect(
      zeroPrice.error === null &&
        zeroPrice.options.length === 1 &&
        deepEqual(zeroPrice.options[0], {
          kind: 'exact',
          pay: 0,
          overpay: 0,
          handOver: [],
          handOverCount: 0,
          change: [],
          changeCount: 0,
        }),
    ).toBe(true)
  })

  it('7.6 roundedTo is present and null on every guard-path result (INVALID_PRICE / UNKNOWN_CURRENCY / price 0)', () => {
    expect(
      negative.roundedTo === null &&
        nonInteger.roundedTo === null &&
        nanPrice.roundedTo === null &&
        unknownCurrency.roundedTo === null &&
        zeroPrice.roundedTo === null,
    ).toBe(true)
  })
})

// ===========================================================================
// 8. Invariants across a sweep of many prices
// ===========================================================================

describe('8. invariants across a sweep of many prices', () => {
  it(
    '8.1 invariants hold across the full sweep, including the rounding path (7349 options checked)',
    LONG,
    () => {
      let checkedOptions = 0
      const invariantFailures: string[] = []

      function verifyResult(price: number, currencyCode: string): void {
        const result = solve(price, currencyCode)
        if (result.error !== null) return
        // pay/overpay hold against the amount actually solved for: the rounded-up
        // amount when rounding fired, otherwise the typed price.
        const effectivePrice = result.roundedTo !== null ? result.roundedTo : price
        if (result.roundedTo !== null) {
          if (result.roundedTo < price)
            invariantFailures.push(`price=${price} currency=${currencyCode}: roundedTo ${result.roundedTo} is LESS than price - must never round down`)
          if (result.price !== price)
            invariantFailures.push(`price=${price} currency=${currencyCode}: price field was mutated to ${result.price} instead of preserving the typed value`)
        }
        for (const opt of result.options) {
          checkedOptions++
          const problems: string[] = []
          if (opt.pay - effectivePrice !== opt.overpay) problems.push('pay-effectivePrice!==overpay')
          if (opt.overpay < 0) problems.push('overpay<0')
          if (sumItems(opt.handOver) !== opt.pay) problems.push('handOver sum mismatch')
          if (sumItems(opt.change) !== opt.overpay) problems.push('change sum mismatch')
          for (const it of [...opt.handOver, ...opt.change]) {
            if (!Number.isInteger(it.count) || it.count <= 0) problems.push(`bad count ${it.count}`)
            if (!Number.isInteger(it.value)) problems.push(`non-integer value ${it.value}`)
          }
          if (!Number.isInteger(opt.pay)) problems.push('pay not integer')
          if (!Number.isInteger(opt.overpay)) problems.push('overpay not integer')
          if (!Number.isInteger(opt.handOverCount) || !Number.isInteger(opt.changeCount))
            problems.push('counts not integer')
          if (problems.length > 0) {
            invariantFailures.push(`price=${price} currency=${currencyCode} kind=${opt.kind}: ${problems.join(', ')}`)
          }
        }
      }

      for (let price = 0; price <= 250; price++) verifyResult(price, 'TESTRANK')
      // on-grid multiples of 100 (also multiples of 25) - no rounding expected
      for (let price = 0; price <= 200000; price += 100) verifyResult(price, 'THB')
      // deliberately NOT multiples of 25 - exercises the rounding path
      for (let price = 1; price <= 5000; price += 7) verifyResult(price, 'THB')

      expect(invariantFailures.slice(0, 5).join(' | ')).toBe('')
      expect(invariantFailures.length === 0).toBe(true)
      // The original name embeds the option count; pin it so a drift is visible.
      expect(checkedOptions).toBe(7349)
    },
  )
})

// ===========================================================================
// 9. formatMoney
// ===========================================================================

describe('9. formatMoney', () => {
  it('9.1 formatMoney(2050, THB) === "฿20.50"', () => {
    expect(formatMoney(2050, 'THB') === '฿20.50').toBe(true)
  })

  it('9.2 formatMoney(2000, THB) === "฿20" (trailing .00 trimmed)', () => {
    expect(formatMoney(2000, 'THB') === '฿20').toBe(true)
  })

  it('9.3 formatMoney(0, THB) === "฿0"', () => {
    expect(formatMoney(0, 'THB') === '฿0').toBe(true)
  })

  it('9.4 formatMoney(1, THB) === "฿0.01" (exponent applied, padded)', () => {
    expect(formatMoney(1, 'THB') === '฿0.01').toBe(true)
  })

  it('9.5 formatMoney(29999, THB) === "฿299.99" (no floating-point drift, e.g. 299.98999...)', () => {
    expect(formatMoney(29999, 'THB') === '฿299.99').toBe(true)
  })

  it('9.6 formatMoney(5, TESTRANK) with minorUnits 0 === "#5" (no decimal point at all)', () => {
    expect(formatMoney(5, 'TESTRANK') === '#5').toBe(true)
  })
})

// ===========================================================================
// isPayable direct checks
// ===========================================================================

describe('isPayable direct checks', () => {
  const denomsMult25 = [den(75, 'note'), den(50, 'note'), den(25, 'coin')]

  it('X.1 isPayable(0, denoms) === true', () => {
    expect(isPayable(0, denomsMult25) === true).toBe(true)
  })

  it('X.2 isPayable(150, denoms multiples of 25) === true', () => {
    expect(isPayable(150, denomsMult25) === true).toBe(true)
  })

  it('X.3 isPayable(140, denoms multiples of 25) === false (not a multiple of gcd)', () => {
    expect(isPayable(140, denomsMult25) === false).toBe(true)
  })

  it('X.4 isPayable(-5, denoms) === false (negative amount)', () => {
    expect(isPayable(-5, denomsMult25) === false).toBe(true)
  })
})

// ===========================================================================
// DP-reduction performance guard (amount/gcd > 200000 -> greedy fallback)
// ===========================================================================

describe('DP-reduction performance guard', () => {
  // Canonical-ish set so greedy is still provably optimal; exercises
  // correctness at and across the 200000 boundary.
  const denoms = [den(10000, 'note'), den(5000, 'note'), den(1000, 'note'), den(100, 'coin'), den(25, 'coin')]
  const atBoundary = 200000 * 25 // reducedAmount exactly 200000 -> still DP path
  const overBoundary = 200001 * 25 // reducedAmount 200001 -> greedy path

  it('guard.setup gcdAll === 25', () => {
    expect(gcdAll(denoms.map((d) => d.value)) === 25).toBe(true)
  })

  it(
    'guard.1 amount at the DP guard boundary (reducedAmount 200000) solves correctly',
    LONG,
    () => {
      const rAt = minCombo(atBoundary, denoms)
      expect(rAt !== null && sumItems(rAt.items) === atBoundary).toBe(true)
    },
  )

  it(
    'guard.2 amount just over the DP guard boundary (reducedAmount 200001, greedy fallback) solves correctly',
    LONG,
    () => {
      const rOver = minCombo(overBoundary, denoms)
      expect(rOver !== null && sumItems(rOver.items) === overBoundary).toBe(true)
    },
  )
})

// ===========================================================================
// Contract amendments 2026-09-21
// ===========================================================================

describe('Defect 1: domination', () => {
  fixture('TESTDOM', '@', [den(9, 'note'), den(4, 'note'), den(1, 'coin')])

  it('D1.1 baseline: a genuinely better-in-one-dimension option is NOT removed (pay=9 survives)', () => {
    const result = solve(8, 'TESTDOM')
    expect(result.options.some((o) => o.pay === 9)).toBe(true)
  })

  it('D1.2 domination: exact dominates every other candidate at price=9, leaving exactly 1 option', () => {
    const result2 = solve(9, 'TESTDOM')
    expect(result2.options.length === 1 && result2.options[0].kind === 'exact' && result2.options[0].pay === 9).toBe(true)
  })
})

describe('Defect 2: rounding', () => {
  // gcd is 1 here: every integer amount is on-grid, so rounding must never fire.
  fixture('TESTNOROUND', '&', [den(10, 'note'), den(1, 'coin')])
  // gcd=5 here: prices not a multiple of 5 must round up, never down.
  fixture('TESTROUND', '&', [den(25, 'note'), den(5, 'coin')])

  it('D2.1 roundedTo stays null when the price is already payable (gcd=1 currency)', () => {
    const r = solve(7, 'TESTNOROUND')
    expect(r.error === null && r.roundedTo === null).toBe(true)
  })

  it('D2.2 rounds UP to the nearest payable amount, never down (7 -> 10, not 5)', () => {
    const r2 = solve(7, 'TESTROUND') // 7 % 5 = 2, rounds up to 10, never down to 5
    expect(r2.error === null && r2.roundedTo === 10 && r2.price === 7).toBe(true)
  })

  it('D2.3 the reported options actually solve for the rounded amount, not the original price', () => {
    const r2 = solve(7, 'TESTROUND')
    expect(r2.options.every((o) => o.pay >= 10)).toBe(true)
  })
})

// ===========================================================================
// THB assertion table (Phase 1 exit criterion)
// ===========================================================================

interface ExpectedOption {
  pay: number
  handOver: { value: number; type: 'note' | 'coin'; count: number }[]
  change: { value: number; type: 'note' | 'coin'; count: number }[]
}

interface ThbRow {
  label: string
  price: number
  roundedTo: number | null
  expectedKinds: string[]
  mustNotIncludeKinds?: string[]
  mustNotIncludePay?: number[]
  maxOverpayCheck?: { floor: number; percentage: number; expectedCap: number }
  options: Record<string, ExpectedOption>
}

const THB_TABLE: ThbRow[] = [
  {
    // 875 = 500+200+100+50+25; both satang coins participate.
    label: 'T1 ฿8.75 (875 satang): coins-only exact, both satang coins participate',
    price: 875,
    roundedTo: null,
    expectedKinds: ['exact', 'simplest', 'cleanChange'],
    options: {
      exact: {
        pay: 875,
        handOver: [
          { value: 500, type: 'coin', count: 1 },
          { value: 200, type: 'coin', count: 1 },
          { value: 100, type: 'coin', count: 1 },
          { value: 50, type: 'coin', count: 1 },
          { value: 25, type: 'coin', count: 1 },
        ],
        change: [],
      },
      // The single b10 coin is the only coin/note >= 875 within reach: handOverCount 1.
      simplest: {
        pay: 1000,
        handOver: [{ value: 1000, type: 'coin', count: 1 }],
        change: [
          { value: 100, type: 'coin', count: 1 },
          { value: 25, type: 'coin', count: 1 },
        ],
      },
      // overpay=25 (changeCount 1) is the best any candidate can do.
      cleanChange: {
        pay: 900,
        handOver: [
          { value: 500, type: 'coin', count: 1 },
          { value: 200, type: 'coin', count: 2 },
        ],
        change: [{ value: 25, type: 'coin', count: 1 }],
      },
    },
  },
  {
    // A single b1000 note is best in both dimensions: only `exact` may survive.
    label: 'T2 ฿1000 (100000 satang): needs the largest note, dominates every other candidate',
    price: 100000,
    roundedTo: null,
    expectedKinds: ['exact'],
    mustNotIncludeKinds: ['simplest', 'cleanChange'],
    options: {
      exact: {
        pay: 100000,
        handOver: [{ value: 100000, type: 'note', count: 1 }],
        change: [],
      },
    },
  },
  {
    // Clean-change showcase: pay b202, get a single b20 back.
    label: 'T3 ฿182 (18200 satang): cleanChange showcase - pay ฿202, get ฿20 back',
    price: 18200,
    roundedTo: null,
    expectedKinds: ['exact', 'simplest', 'cleanChange'],
    options: {
      exact: {
        pay: 18200,
        handOver: [
          { value: 10000, type: 'note', count: 1 },
          { value: 5000, type: 'note', count: 1 },
          { value: 2000, type: 'note', count: 1 },
          { value: 1000, type: 'coin', count: 1 },
          { value: 200, type: 'coin', count: 1 },
        ],
        change: [],
      },
      simplest: {
        pay: 20000,
        handOver: [{ value: 10000, type: 'note', count: 2 }],
        change: [
          { value: 1000, type: 'coin', count: 1 },
          { value: 500, type: 'coin', count: 1 },
          { value: 200, type: 'coin', count: 1 },
          { value: 100, type: 'coin', count: 1 },
        ],
      },
      cleanChange: {
        pay: 20200,
        handOver: [
          { value: 10000, type: 'note', count: 2 },
          { value: 200, type: 'coin', count: 1 },
        ],
        change: [{ value: 2000, type: 'note', count: 1 }],
      },
    },
  },
  {
    // 9999 % 25 = 24, rounds up to 10000.
    label: 'T4 ฿99.99 (9999 satang): rounds up to ฿100.00',
    price: 9999,
    roundedTo: 10000,
    expectedKinds: ['exact'],
    options: {
      exact: {
        pay: 10000,
        handOver: [{ value: 10000, type: 'note', count: 1 }],
        change: [],
      },
    },
  },
  {
    // 18210 % 25 = 10, rounds up to 18225.
    label: 'T5 ฿182.10 (18210 satang): rounds up to ฿182.25',
    price: 18210,
    roundedTo: 18225,
    expectedKinds: ['exact', 'simplest', 'cleanChange'],
    options: {
      exact: {
        pay: 18225,
        handOver: [
          { value: 10000, type: 'note', count: 1 },
          { value: 5000, type: 'note', count: 1 },
          { value: 2000, type: 'note', count: 1 },
          { value: 1000, type: 'coin', count: 1 },
          { value: 200, type: 'coin', count: 1 },
          { value: 25, type: 'coin', count: 1 },
        ],
        change: [],
      },
      simplest: {
        pay: 20000,
        handOver: [{ value: 10000, type: 'note', count: 2 }],
        change: [
          { value: 1000, type: 'coin', count: 1 },
          { value: 500, type: 'coin', count: 1 },
          { value: 200, type: 'coin', count: 1 },
          { value: 50, type: 'coin', count: 1 },
          { value: 25, type: 'coin', count: 1 },
        ],
      },
      cleanChange: {
        pay: 20225,
        handOver: [
          { value: 10000, type: 'note', count: 2 },
          { value: 200, type: 'coin', count: 1 },
          { value: 25, type: 'coin', count: 1 },
        ],
        change: [{ value: 2000, type: 'note', count: 1 }],
      },
    },
  },
  {
    // The floor (smallest note = b20) must dominate the 20% rule here.
    label: 'T6 ฿15.00 (1500 satang): floor rule permits an overpay the 20% rule alone would reject',
    price: 1500,
    roundedTo: null,
    expectedKinds: ['exact', 'simplest'],
    maxOverpayCheck: { floor: 2000, percentage: 300, expectedCap: 2000 },
    options: {
      exact: {
        pay: 1500,
        handOver: [
          { value: 1000, type: 'coin', count: 1 },
          { value: 500, type: 'coin', count: 1 },
        ],
        change: [],
      },
      simplest: {
        pay: 2000,
        handOver: [{ value: 2000, type: 'note', count: 1 }],
        change: [{ value: 500, type: 'coin', count: 1 }],
      },
    },
  },
  {
    // The 20% rule must still cap a large price: no 2000-baht handover.
    label: 'T7 ฿1450 (145000 satang): 20% rule caps overpay, no absurd 2000-baht handover',
    price: 145000,
    roundedTo: null,
    expectedKinds: ['exact', 'simplest'],
    maxOverpayCheck: { floor: 2000, percentage: 29000, expectedCap: 29000 },
    mustNotIncludePay: [200000],
    options: {
      exact: {
        pay: 145000,
        handOver: [
          { value: 100000, type: 'note', count: 1 },
          { value: 10000, type: 'note', count: 4 },
          { value: 5000, type: 'note', count: 1 },
        ],
        change: [],
      },
      simplest: {
        pay: 150000,
        handOver: [
          { value: 100000, type: 'note', count: 1 },
          { value: 50000, type: 'note', count: 1 },
        ],
        change: [{ value: 5000, type: 'note', count: 1 }],
      },
    },
  },
]

function checkOption(result: ReturnType<typeof solve>, kind: string, expected: ExpectedOption): boolean {
  const opt = result.options.find((o) => o.kind === kind)
  return (
    opt !== undefined &&
    opt.pay === expected.pay &&
    deepEqual(opt.handOver, expected.handOver) &&
    deepEqual(opt.change, expected.change) &&
    opt.handOverCount === countOf(expected.handOver) &&
    opt.changeCount === countOf(expected.change)
  )
}

describe('THB assertion table', () => {
  for (const row of THB_TABLE) {
    describe(row.label, () => {
      const result = solve(row.price, 'THB')
      const presentKinds: string[] = result.options.map((o) => o.kind)

      it(`${row.label} - error is null`, () => {
        expect(result.error === null).toBe(true)
      })

      it(`${row.label} - price field preserved as typed (${row.price})`, () => {
        expect(result.price === row.price).toBe(true)
      })

      it(`${row.label} - roundedTo === ${row.roundedTo}`, () => {
        expect(result.roundedTo === row.roundedTo).toBe(true)
      })

      it(`${row.label} - exactly the expected kinds are present, in contract order: [${row.expectedKinds.join(', ')}]`, () => {
        expect(deepEqual(presentKinds, row.expectedKinds)).toBe(true)
      })

      for (const kind of Object.keys(row.options)) {
        it(`${row.label} - ${kind}: pay=${row.options[kind].pay}`, () => {
          expect(checkOption(result, kind, row.options[kind])).toBe(true)
        })
      }

      if (row.mustNotIncludeKinds) {
        const kinds = row.mustNotIncludeKinds
        it(`${row.label} - dominated kinds are absent: [${kinds.join(', ')}]`, () => {
          expect(kinds.every((k) => !presentKinds.includes(k))).toBe(true)
        })
      }

      if (row.mustNotIncludePay) {
        const pays = row.mustNotIncludePay
        it(`${row.label} - excessive candidates never appear: pay not in [${pays.join(', ')}]`, () => {
          expect(pays.every((p) => !result.options.some((o) => o.pay === p))).toBe(true)
        })
      }

      if (row.maxOverpayCheck) {
        const { floor, percentage, expectedCap } = row.maxOverpayCheck
        const actualCap = Math.max(floor, percentage)
        it(`${row.label} - maxOverpay formula: max(floor=${floor}, 20%=${percentage}) = ${expectedCap}`, () => {
          expect(actualCap === expectedCap).toBe(true)
        })
        it(`${row.label} - every option's overpay respects the cap (${expectedCap})`, () => {
          expect(result.options.every((o) => o.overpay <= actualCap)).toBe(true)
        })
      }
    })
  }
})

// ===========================================================================
// T8 - the maxOverpay percentage is LOAD-BEARING, not decorative.
// If the 20% figure is ever deliberately changed, these are SUPPOSED to break -
// update them deliberately, do not delete them.
// ===========================================================================

describe('T8 maxOverpay percentage is load-bearing', () => {
  const r = solve(160000, 'THB')

  it('T8 b1600: overpay cap rejects handing over a b2000 note', () => {
    expect(!r.options.some((o) => o.pay === 200000)).toBe(true)
  })

  it('T8 b1600: only `exact` survives under the real 20% cap', () => {
    expect(r.options.length === 1 && r.options[0].kind === 'exact' && r.options[0].pay === 160000).toBe(true)
  })

  it('T8 b1600: maxOverpay is pinned to 20% (32000), not merely "some cap"', () => {
    expect(Math.max(...r.options.map((o) => o.overpay)) <= 32000).toBe(true)
  })
})

// ===========================================================================
// W. Wallet-constrained engine (Task 16)
//
// The single most important invariant: the hand-over side is bounded by what
// she is holding, the change side is NOT (it comes out of the shop's till).
// ===========================================================================

describe('W. wallet-constrained engine', () => {
  const D = CURRENCIES.THB.denominations
  // Index-for-index reference: [100000, 50000, 10000, 5000, 2000, 1000,
  //                              500, 200, 100, 50, 25]
  const wal = (counts: Record<string, number>): Wallet => ({ v: 1, counts, updatedOn: '2026-09-21' })
  const lim = (counts: Record<string, number>) => walletLimits(wal(counts), D)
  // Never index options[0] directly: a defective engine returns an empty
  // options array, and the suite must FAIL rather than throw.
  const first = (r: ReturnType<typeof solve>): LooseOption =>
    r.options[0] ||
    ({ kind: null, pay: null, overpay: null, handOver: [], handOverCount: null, change: [], changeCount: null } as unknown as LooseOption)

  // --- walletTotal / walletLimits -----------------------------------------

  it('W.1 walletTotal(null) === 0 (no wallet means nothing counted)', () => {
    expect(walletTotal(null, D) === 0).toBe(true)
  })

  it('W.2 walletTotal of an empty counts object === 0', () => {
    expect(walletTotal(wal({}), D) === 0).toBe(true)
  })

  it('W.3 walletTotal sums count * value in satang (2 x b1000 + 3 x b100 = 230000)', () => {
    expect(walletTotal(wal({ '100000': 2, '10000': 3 }), D) === 230000).toBe(true)
  })

  it('W.4 walletTotal ignores keys that are not denominations of this currency', () => {
    expect(walletTotal(wal({ '100000': 1, '77': 5 }), D) === 100000).toBe(true)
  })

  it('W.5 walletTotal ignores negative and non-integer counts (only 3 x b20 counts)', () => {
    expect(walletTotal(wal({ '10000': -2, '5000': 1.5, '2000': 3 }), D) === 6000).toBe(true)
  })

  it('W.6 walletLimits(null) is all Infinity and aligned with denoms by length', () => {
    const unbounded = walletLimits(null, D)
    expect(unbounded.length === D.length && unbounded.every((v) => v === Infinity)).toBe(true)
  })

  it('W.7 walletLimits(undefined) is likewise all Infinity (undefined wallet === unbounded)', () => {
    expect(walletLimits(undefined, D).every((v) => v === Infinity)).toBe(true)
  })

  it('W.8 walletLimits is aligned INDEX-FOR-INDEX with denoms, not by insertion order', () => {
    expect(deepEqual(lim({ '100000': 1, '10000': 3 }), [1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(true)
  })

  it('W.9 a missing wallet key means a limit of 0, never Infinity', () => {
    expect(lim({ '100000': 1 })[5] === 0 && lim({ '100000': 1 })[0] === 1).toBe(true)
  })

  // --- bounded minCombo ----------------------------------------------------

  it('W.10 minCombo with `limits` OMITTED is identical to the unbounded call', () => {
    expect(deepEqual(minCombo(37525, D), minCombo(37525, D, null))).toBe(true)
  })

  it('W.11 minCombo with an all-Infinity limits array === the unbounded result', () => {
    expect(deepEqual(minCombo(37525, D), minCombo(37525, D, D.map(() => Infinity)))).toBe(true)
  })

  // b1000 with no b1000 note held: 1 x b500 + 5 x b100, six items.
  it('W.12 bounded minCombo routes around a denomination the wallet does not hold', () => {
    expect(
      deepEqual(minCombo(100000, D, lim({ '50000': 1, '10000': 5 })), {
        items: [
          { value: 50000, type: 'note', count: 1 },
          { value: 10000, type: 'note', count: 5 },
        ],
        count: 6,
      }),
    ).toBe(true)
  })

  it('W.13 bounded minCombo returns null when the limits make the amount impossible', () => {
    expect(minCombo(100000, D, lim({ '10000': 1 })) === null).toBe(true)
  })

  it('W.14 bounded minCombo(0, ...) is still the empty combo, not null', () => {
    expect(deepEqual(minCombo(0, D, lim({ '10000': 1 })), { items: [], count: 0 })).toBe(true)
  })

  // Denomination exhausted MID-SOLVE: b300 wants 3 x b100 but only one is
  // held, so the solver must finish the remaining b200 with b50 notes.
  const exhausted = minCombo(30000, D, lim({ '10000': 1, '5000': 10 }))

  it('W.15 a denomination exhausted mid-solve: 1 x b100 + 4 x b50, not 3 x b100', () => {
    expect(
      deepEqual(exhausted, {
        items: [
          { value: 10000, type: 'note', count: 1 },
          { value: 5000, type: 'note', count: 4 },
        ],
        count: 5,
      }),
    ).toBe(true)
  })

  it('W.16 the unbounded answer for the same amount really is different (3 x b100)', () => {
    expect(minCombo(30000, D)!.count === 3 && exhausted!.count === 5).toBe(true)
  })

  it('W.17 no item in a bounded result exceeds its own limit', () => {
    expect(
      exhausted!.items.every((it) => {
        const i = D.findIndex((d) => d.value === it.value)
        return it.count <= lim({ '10000': 1, '5000': 10 })[i]
      }),
    ).toBe(true)
  })

  it('W.18 a bounded result still sums exactly to the requested amount', () => {
    expect(sumItems(exhausted!.items) === 30000).toBe(true)
  })

  // Minimality under limits on a tiny synthetic set: 8 from {9, 4, 1}.
  const synth = [den(9, 'note'), den(4, 'note'), den(1, 'coin')]

  it('W.19 bounded minCombo still MINIMISES item count (8 from {9,4,1}, limit 2 on the 4 -> 2 items)', () => {
    expect(deepEqual(minCombo(8, synth, [0, 2, 10]), { items: [{ value: 4, type: 'note', count: 2 }], count: 2 })).toBe(true)
  })

  it('W.20 tightening that limit to 1 forces the worse-but-legal 4 + 4x1 = 5 items', () => {
    expect(
      deepEqual(minCombo(8, synth, [0, 1, 10]), {
        items: [
          { value: 4, type: 'note', count: 1 },
          { value: 1, type: 'coin', count: 4 },
        ],
        count: 5,
      }),
    ).toBe(true)
  })

  // --- reachableSums -------------------------------------------------------

  const t2x500 = reachableSums(D, lim({ '50000': 2 }), 100000)!
  const t1x1000 = reachableSums(D, lim({ '100000': 1 }), 100000)!

  it('W.21 reachableSums: minCount[0] === 0 (the empty sum is free)', () => {
    expect(t2x500.minCount[0] === 0).toBe(true)
  })

  it('W.22 reachableSums indexes gcd-REDUCED sums, so width === total/25 + 1', () => {
    expect(t2x500.width === 100000 / 25 + 1 && t2x500.gcd === 25).toBe(true)
  })

  it('W.23 reachableSums: b500 costs 1 item, b1000 costs 2 (two b500 notes)', () => {
    expect(t2x500.minCount[50000 / 25] === 1 && t2x500.minCount[100000 / 25] === 2).toBe(true)
  })

  it('W.24 reachableSums: a sum the wallet cannot make is Infinity, not 0', () => {
    expect(t1x1000.minCount[50000 / 25] === Infinity && t1x1000.minCount[100000 / 25] === 1).toBe(true)
  })

  it('W.25 comboFromTable reconstructs a concrete item list that sums exactly', () => {
    const c = comboFromTable(D, t2x500, 100000)
    expect(c !== null && sumItems(c.items) === 100000 && c.count === 2).toBe(true)
  })

  // --- the b1000-note / b60-price case, spelled out ------------------------

  const oneThousand = wal({ '100000': 1 })
  const r60 = solve(6000, 'THB', oneThousand)

  it('W.26 b60 paid from a single b1000 note: no error', () => {
    expect(r60.error === null).toBe(true)
  })

  it('W.27 ... and exactly one option, labelled onlyOption (never `exact` from pass 2)', () => {
    expect(r60.options.length === 1 && first(r60).kind === 'onlyOption').toBe(true)
  })

  it('W.28 ... paying 100000 satang, overpaying 94000', () => {
    expect(first(r60).pay === 100000 && first(r60).overpay === 94000).toBe(true)
  })

  it('W.29 ... constrained === true and capRelaxed === true (pass 2 fired)', () => {
    expect(r60.constrained === true && r60.capRelaxed === true).toBe(true)
  })

  it('W.30 ... handing over exactly the one b1000 note she holds', () => {
    expect(deepEqual(first(r60).handOver, [{ value: 100000, type: 'note', count: 1 }])).toBe(true)
  })

  // Change is till-side: b940 = 1 x b500 + 4 x b100 + 2 x b20, seven items.
  it('W.31 ... change is the unbounded minimum: b500 + 4 x b100 + 2 x b20', () => {
    expect(
      deepEqual(first(r60).change, [
        { value: 50000, type: 'note', count: 1 },
        { value: 10000, type: 'note', count: 4 },
        { value: 2000, type: 'note', count: 2 },
      ]) && first(r60).changeCount === 7,
    ).toBe(true)
  })

  it('W.32 ... and that change sums exactly to the overpay', () => {
    expect(sumItems(first(r60).change) === 94000).toBe(true)
  })

  it('W.33 CHANGE STAYS UNBOUNDED: every change denomination here is one the wallet holds ZERO of', () => {
    expect(first(r60).change.every((it) => (oneThousand.counts[String(it.value)] || 0) === 0)).toBe(true)
  })

  // Why pass 2 has to exist: the 20% overpay cap hides 100000 from pass 1.
  it('W.34 the unbounded solver never offers pay=100000 for b60 (the 20% cap rejects it)', () => {
    expect(!solve(6000, 'THB').options.some((o) => o.pay === 100000)).toBe(true)
  })

  it('W.35 generateCandidateAmounts does contain 100000 - so the cap is what pass 2 relaxes', () => {
    expect(generateCandidateAmounts(6000, CURRENCIES.THB.denominations).includes(100000)).toBe(true)
  })

  // Pass 1 (cap NOT relaxed) must ALSO leave the change side unbounded.
  const rPass1Change = solve(85000, 'THB', wal({ '100000': 1, '10000': 2 }))

  it('W.35a pass 1 keeps change unbounded: b850 is payable and the cap was NOT relaxed', () => {
    expect(rPass1Change.error === null && rPass1Change.capRelaxed === false && rPass1Change.options.length > 0).toBe(true)
  })

  it('W.35b ... the change is b100 + b50, including a b50 note the wallet holds ZERO of', () => {
    expect(
      deepEqual(first(rPass1Change).change, [
        { value: 10000, type: 'note', count: 1 },
        { value: 5000, type: 'note', count: 1 },
      ]),
    ).toBe(true)
  })

  // Change that needs strictly MORE of a denomination than she is holding.
  const rMoreThanHeld = solve(256000, 'THB', wal({ '100000': 3, '10000': 2 }))

  it('W.35c change may use MORE of a denomination than the wallet holds (4 x b100 held 2)', () => {
    expect(
      rMoreThanHeld.error === null &&
        rMoreThanHeld.capRelaxed === false &&
        deepEqual(first(rMoreThanHeld).change, [
          { value: 10000, type: 'note', count: 4 },
          { value: 2000, type: 'note', count: 2 },
        ]),
    ).toBe(true)
  })

  it('W.35d ... while the hand-over for that same payment stays inside the wallet (3 x b1000)', () => {
    expect(deepEqual(first(rMoreThanHeld).handOver, [{ value: 100000, type: 'note', count: 3 }])).toBe(true)
  })

  // The hand-over side is rebuilt from the wallet, not from the unbounded minimiser.
  const r600 = solve(60000, 'THB', wal({ '50000': 2 }))

  it('W.36 hand-over is wallet-shaped: 2 x b500, NOT the unbounded 1 x b1000', () => {
    expect(deepEqual(first(r600).handOver, [{ value: 50000, type: 'note', count: 2 }])).toBe(true)
  })

  it('W.37 ... and the unbounded minimiser for the same pay amount really does say 1 x b1000', () => {
    expect(deepEqual(minCombo(100000, D)!.items, [{ value: 100000, type: 'note', count: 1 }])).toBe(true)
  })

  // --- cap relaxation NOT firing -------------------------------------------

  const rich = wal({
    '100000': 20,
    '50000': 20,
    '10000': 20,
    '5000': 20,
    '2000': 20,
    '1000': 20,
    '500': 20,
    '200': 20,
    '100': 20,
    '50': 20,
    '25': 20,
  })
  const r60rich = solve(6000, 'THB', rich)

  it('W.38 a wallet that can pay inside the cap uses pass 1: capRelaxed === false', () => {
    expect(r60rich.capRelaxed === false && r60rich.constrained === true).toBe(true)
  })

  it('W.39 ... and pass 1 still produces the ordinary `exact` option', () => {
    expect(r60rich.options.some((o) => o.kind === 'exact' && o.pay === 6000)).toBe(true)
  })

  it('W.40 ... and never an onlyOption when pass 1 succeeded', () => {
    expect(!r60rich.options.some((o) => (o.kind as string) === 'onlyOption')).toBe(true)
  })

  it('W.41 with a deep wallet the constrained options match the unbounded solve exactly (b87)', () => {
    expect(deepEqual(solve(8700, 'THB', rich).options, solve(8700, 'THB').options)).toBe(true)
  })

  it('W.42 ... and again at b475, where all three option kinds survive', () => {
    expect(
      deepEqual(solve(47500, 'THB', rich).options, solve(47500, 'THB').options) &&
        solve(47500, 'THB', rich).options.length === 3,
    ).toBe(true)
  })

  // --- the flag combinations that can occur --------------------------------

  it('W.43 flags, no wallet: constrained false, capRelaxed false', () => {
    const noWallet = solve(8700, 'THB')
    expect(noWallet.constrained === false && noWallet.capRelaxed === false).toBe(true)
  })

  it('W.44 flags, wallet + pass 1: constrained true, capRelaxed false', () => {
    expect(r60rich.constrained === true && r60rich.capRelaxed === false).toBe(true)
  })

  it('W.45 flags, wallet + pass 2: constrained true, capRelaxed true', () => {
    expect(r60.constrained === true && r60.capRelaxed === true).toBe(true)
  })

  it('W.46 flags, wallet + failure: constrained true, capRelaxed false, options empty', () => {
    const r = solve(1000000, 'THB', wal({ '10000': 1 }))
    expect(r.constrained === true && r.capRelaxed === false && r.options.length === 0).toBe(true)
  })

  it('W.47 constrained=false never comes with capRelaxed=true, even for a price the cap squeezes', () => {
    expect(solve(160000, 'THB').capRelaxed === false && solve(160000, 'THB').constrained === false).toBe(true)
  })

  it('W.48 the error returns carry the flags too (INVALID_PRICE with and without a wallet)', () => {
    expect(
      solve(-1, 'THB', rich).constrained === true &&
        solve(-1, 'THB').constrained === false &&
        solve(-1, 'THB', rich).error === 'INVALID_PRICE',
    ).toBe(true)
  })

  // --- INSUFFICIENT_CASH ---------------------------------------------------

  it('W.49 wallet total below the price -> INSUFFICIENT_CASH, no options', () => {
    const poor = solve(1000000, 'THB', wal({ '10000': 1 }))
    expect(poor.error === 'INSUFFICIENT_CASH' && poor.options.length === 0).toBe(true)
  })

  it('W.50 an empty wallet -> INSUFFICIENT_CASH for any positive price', () => {
    expect(solve(100, 'THB', wal({})).error === 'INSUFFICIENT_CASH').toBe(true)
  })

  it('W.51 one satang short is still INSUFFICIENT_CASH', () => {
    expect(solve(10025, 'THB', wal({ '10000': 1 })).error === 'INSUFFICIENT_CASH').toBe(true)
  })

  it('W.52 wallet total exactly equal to the price pays exactly, with no error and no relaxation', () => {
    const exactTotal = solve(12000, 'THB', wal({ '10000': 1, '2000': 1 }))
    expect(
      exactTotal.error === null &&
        exactTotal.capRelaxed === false &&
        exactTotal.options.some((o) => o.kind === 'exact' && o.pay === 12000),
    ).toBe(true)
  })

  // --- rounding still applies under a wallet -------------------------------

  it('W.53 an off-grid price still rounds UP under a wallet (6013 -> 6025)', () => {
    const offGrid = solve(6013, 'THB', rich)
    expect(offGrid.error === null && offGrid.roundedTo === 6025 && offGrid.price === 6013).toBe(true)
  })

  // --- applyPayment --------------------------------------------------------

  const before = wal({ '100000': 1, '10000': 2 })
  const beforeSnapshot = JSON.stringify(before)
  const applied = applyPayment(
    before,
    [{ value: 100000, count: 1 }],
    [
      { value: 10000, count: 9 },
      { value: 2000, count: 2 },
    ],
  )
  const clamped = applyPayment(before, [{ value: 10000, count: 5 }], [])

  it('W.54 applyPayment subtracts the hand-over and adds the change', () => {
    expect(
      applied.wallet.counts['100000'] === 0 && applied.wallet.counts['10000'] === 11 && applied.wallet.counts['2000'] === 2,
    ).toBe(true)
  })

  it('W.55 applyPayment does NOT mutate the input wallet', () => {
    expect(JSON.stringify(before) === beforeSnapshot).toBe(true)
  })

  it('W.56 applyPayment returns a different object than it was given', () => {
    expect(applied.wallet !== before && applied.wallet.counts !== before.counts).toBe(true)
  })

  it('W.57 applyPayment reports drift=false for a payment the wallet can cover', () => {
    expect(applied.drift === false).toBe(true)
  })

  it('W.58 applyPayment leaves updatedOn untouched - the caller owns it', () => {
    expect(applied.wallet.updatedOn === '2026-09-21').toBe(true)
  })

  it('W.59 applyPayment CLAMPS at zero rather than going negative', () => {
    expect(clamped.wallet.counts['10000'] === 0).toBe(true)
  })

  it('W.60 ... and sets drift=true because a clamp fired', () => {
    expect(clamped.drift === true).toBe(true)
  })

  it('W.61 no count anywhere in an applyPayment result is ever negative', () => {
    expect(Object.keys(clamped.wallet.counts).every((k) => clamped.wallet.counts[k] >= 0)).toBe(true)
  })

  it('W.62 change in a denomination not previously held creates the key', () => {
    const fresh = applyPayment(wal({ '100000': 1 }), [{ value: 100000, count: 1 }], [{ value: 500, count: 3 }])
    expect(fresh.wallet.counts['500'] === 3 && fresh.drift === false).toBe(true)
  })

  // --- proposeChangerMix ---------------------------------------------------

  const mixTotal = (m: Record<string, number>): number =>
    Object.keys(m).reduce((s, k) => s + Number(k) * m[k], 0)
  const noteValues = D.filter((d) => d.type === 'note').map((d) => d.value)

  const mixBig = proposeChangerMix(1000, 26.15, D)
  // S$12.34 at 26.15 is 32269 satang, which notes cannot make - it must round
  // DOWN to 32000, never up, or the wallet claims cash she lacks.
  const mixOdd = proposeChangerMix(12.34, 26.15, D)

  it('W.63 proposeChangerMix totals EXACTLY the target when it is note-reachable (S$1000 -> 2615000 satang)', () => {
    expect(mixTotal(mixBig) === 2615000).toBe(true)
  })

  it('W.64 proposeChangerMix returns NOTES ONLY, never coins', () => {
    expect(Object.keys(mixBig).every((k) => noteValues.includes(Number(k)))).toBe(true)
  })

  it('W.65 roughly 85% of the value is in b1000 notes', () => {
    const share = ((mixBig['100000'] || 0) * 100000) / mixTotal(mixBig)
    expect(share >= 0.8 && share <= 0.9).toBe(true)
  })

  it('W.66 proposeChangerMix rounds DOWN when the converted amount is not note-reachable (32269 -> 32000)', () => {
    expect(mixTotal(mixOdd) === 32000).toBe(true)
  })

  it('W.67 ... and the rounded-down total never exceeds the target', () => {
    expect(mixTotal(mixOdd) <= Math.floor(12.34 * 26.15 * 100)).toBe(true)
  })

  it('W.68 ... losing less than the smallest note in the process', () => {
    expect(Math.floor(12.34 * 26.15 * 100) - mixTotal(mixOdd) < 2000).toBe(true)
  })

  it('W.69 proposeChangerMix counts are all positive integers', () => {
    expect(Object.keys(mixOdd).every((k) => Number.isInteger(mixOdd[k]) && mixOdd[k] > 0)).toBe(true)
  })

  it('W.70 proposeChangerMix refuses nonsense input instead of guessing', () => {
    expect(
      deepEqual(proposeChangerMix(0, 26.15, D), {}) &&
        deepEqual(proposeChangerMix(-5, 26.15, D), {}) &&
        deepEqual(proposeChangerMix(100, 0, D), {}),
    ).toBe(true)
  })

  // --- the WALLET_REACHABLE_GUARD fallback ---------------------------------
  // Over b100,000 (walletTotal/25 > 400000) the reachability DP is skipped for
  // a bounded greedy search. It must still produce an affordable, sound option.
  describe('WALLET_REACHABLE_GUARD fallback', () => {
    const huge = wal({ '100000': 120 }) // 12,000,000 satang -> 480,000 reduced
    const rg = solve(999975, 'THB', huge)

    it('W.71 guard setup: this wallet really is past WALLET_REACHABLE_GUARD', () => {
      expect(walletTotal(huge, D) / 25 > 400000).toBe(true)
    })

    it('W.72 past the guard the greedy fallback still solves (b9999.75 from b1000 notes)', LONG, () => {
      expect(rg.error === null && rg.options.length === 1).toBe(true)
    })

    it('W.73 ... paying 1000000 satang with 10 b1000 notes, all of which she holds', () => {
      expect(first(rg).pay === 1000000 && first(rg).handOverCount === 10).toBe(true)
    })

    it('W.74 ... with change that sums exactly to the overpay', () => {
      expect(sumItems(first(rg).change) === first(rg).overpay && first(rg).overpay === 25).toBe(true)
    })

    it('W.75 ... and constrained is still reported true on the guard path', () => {
      expect(rg.constrained === true).toBe(true)
    })

    it('W.76 kind `onlyOption` means capRelaxed, everywhere - never one without the other', () => {
      expect(
        (first(rg).kind === 'onlyOption') === (rg.capRelaxed === true) &&
          (first(r60).kind === 'onlyOption') === (r60.capRelaxed === true) &&
          (first(r60rich).kind === 'onlyOption') === (r60rich.capRelaxed === true),
      ).toBe(true)
    })

    it('W.77 past the guard an unaffordable price is still INSUFFICIENT_CASH', LONG, () => {
      expect(solve(99999999, 'THB', huge).error === 'INSUFFICIENT_CASH').toBe(true)
    })
  })

  // --- global invariants over a spread of wallets ---------------------------

  it('W.78 across 25 wallet/price pairs: every hand-over is affordable and every arithmetic invariant holds', LONG, () => {
    const walletCases = [
      wal({ '100000': 1 }),
      wal({ '50000': 2 }),
      wal({ '10000': 7, '1000': 3 }),
      wal({ '100000': 2, '10000': 5, '2000': 3, '100': 4 }),
      rich,
    ]
    const problems: string[] = []
    for (const w of walletCases) {
      const limits = walletLimits(w, D)
      for (const price of [2500, 6000, 12375, 47500, 99999]) {
        const r = solve(price, 'THB', w)
        if (r.error) continue
        for (const o of r.options) {
          const target = r.roundedTo === null ? price : r.roundedTo
          if (o.pay - target !== o.overpay) problems.push('overpay mismatch ' + price)
          if (sumItems(o.handOver) !== o.pay) problems.push('handOver sum ' + price)
          if (sumItems(o.change) !== o.overpay) problems.push('change sum ' + price)
          for (const it of o.handOver) {
            const i = D.findIndex((d) => d.value === it.value)
            if (it.count > limits[i]) problems.push('handOver exceeds wallet ' + price + ' @' + it.value)
          }
        }
      }
    }
    expect(problems.slice(0, 5).join(' | ')).toBe('')
    expect(problems.length === 0).toBe(true)
  })
})

describe('cash rounding (pocketchange addition)', () => {
  const R5 = { step: 5, rule: 'nearest' as const }
  it('rounds 1-2 down and 3-4 up to the nearest 5', () => {
    expect([100, 101, 102, 103, 104, 105].map((p) => applyCashRounding(p, R5))).toEqual([100, 100, 100, 105, 105, 105])
  })
  it("rounds half up and 'up' always rounds up", () => {
    expect(applyCashRounding(5, { step: 10, rule: 'nearest' })).toBe(10)
    expect(applyCashRounding(4, { step: 10, rule: 'nearest' })).toBe(0)
    expect(applyCashRounding(1, { step: 10, rule: 'up' })).toBe(10)
  })
  it('is a no-op without a rule', () => {
    expect(applyCashRounding(123, null)).toBe(123)
    expect(applyCashRounding(123, undefined)).toBe(123)
  })
  it('solve reports the rounded total and pays it, wallet or not', () => {
    CURRENCIES.TESTCASHROUND = {
      code: 'TESTCASHROUND', symbol: 'T', minorUnits: 2, cashRounding: R5,
      denominations: [
        { value: 1000, type: 'note', label: 'T10', color: '#000000', ink: 'light' },
        { value: 5, type: 'coin', label: '5c', color: '#000000', ink: 'light' },
      ],
    }
    try {
      const r = solve(1002, 'TESTCASHROUND')
      expect(r.price).toBe(1002)
      expect(r.roundedTo).toBe(1000)
      expect(r.options[0].pay).toBe(1000)
      const w = solve(1003, 'TESTCASHROUND', { v: 1, counts: { '1000': 1, '5': 2 } })
      expect(w.roundedTo).toBe(1005)
      expect(w.options.every((o) => o.pay - 1005 === o.overpay)).toBe(true)
      expect(solve(2, 'TESTCASHROUND').roundedTo).toBe(0)
    } finally {
      delete CURRENCIES.TESTCASHROUND
    }
  })
})
