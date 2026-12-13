import { money } from '../lib/money.ts'
import type { Currency } from '../data/schema.ts'
import { formatRate } from '../lib/format.ts'
import { ageLabel, STALE_MS, toHome, type RatesCache } from '../rates/rates.ts'

interface Props {
  currency: Currency
  home: Currency
  price: number
  rate: number // NaN when none
  source: 'same' | 'manual' | 'live' | 'none'
  cache: RatesCache | null
  onOpen: () => void
}

export function RatesLine({ currency, home, price, rate, source, cache, onOpen }: Props) {
  if (currency.code === home.code) return null
  const hasRate = source === 'manual' || source === 'live'
  const now = Date.now()
  const stale = source === 'live' && cache !== null && now - cache.fetchedAt > STALE_MS
  const conv = hasRate && price > 0 ? toHome(price, currency.minorUnits, rate, home.minorUnits) : null

  let pill = 'Set a rate'
  if (hasRate) {
    pill = `1 ${home.code} = ${formatRate(rate)} ${currency.code}`
    if (source === 'manual') pill += ' · manual'
    else if (cache) pill += ` · ${ageLabel(now - cache.fetchedAt)}`
  }

  return (
    <>
      {conv !== null && <span class="rates-conv">≈ {money(conv, home.code)}</span>}
      <button type="button" class={`rate-pill${stale ? ' rate-pill-stale' : ''}`} aria-haspopup="dialog" onClick={onOpen}>
        {pill}
      </button>
    </>
  )
}
