import { money } from '../lib/money.ts'
import { useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../data/index.ts'
import type { Currency } from '../data/schema.ts'

import { formatRate, parseRate } from '../lib/format.ts'
import { ageLabel, ATTRIBUTION_URL, type RatesCache } from '../rates/rates.ts'
import { parseMajor } from '../wallet/wallet.ts'
import { Sheet } from './Sheet.tsx'

interface Props {
  currency: Currency
  home: Currency
  source: 'same' | 'manual' | 'live' | 'none'
  rate: number
  cache: RatesCache | null
  refreshing: boolean
  error: string | null
  hasWallet: boolean
  lowThreshold: number
  lowIsCustom: boolean
  onHome: (code: string) => void
  onRefresh: () => void
  onManual: (rate: number | null) => void
  onLow: (minor: number | null) => void
  onClose: () => void
}

function majorText(minor: number, minorUnits: number): string {
  return (minor / 10 ** minorUnits).toFixed(minorUnits)
}

export function SettingsSheet(p: Props) {
  const { currency, home } = p
  const same = currency.code === home.code
  const [manual, setManual] = useState(p.source === 'manual' ? formatRate(p.rate) : '')
  const [low, setLow] = useState(p.lowIsCustom ? majorText(p.lowThreshold, currency.minorUnits) : '')

  const manualRate = parseRate(manual)
  const manualBad = manual.trim() !== '' && manualRate === null
  const lowMinor = low.trim() === '' ? null : parseMajor(low, currency.minorUnits)
  const lowBad = low.trim() !== '' && (lowMinor === null || lowMinor <= 0)

  let sourceLine = 'No rate yet'
  if (p.source === 'manual') sourceLine = 'Manual rate'
  else if (p.source === 'live' && p.cache) sourceLine = `Live rate, updated ${ageLabel(Date.now() - p.cache.providerUpdatedAt)}`

  return (
    <Sheet id="settings" title="Settings" onClose={p.onClose}>
      <label class="field">
        <span class="field-label">Home currency</span>
        <select class="select" value={home.code} onChange={(e) => p.onHome((e.currentTarget as HTMLSelectElement).value)}>
          {ALL_CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} - {c.name}
            </option>
          ))}
        </select>
      </label>

      <section class="settings-sec">
        <h3 class="guide-h">
          Rate for {currency.code}
        </h3>
        {same ? (
          <p class="muted">{currency.code} is your home currency, so there is nothing to convert.</p>
        ) : (
          <>
            <p>{sourceLine}</p>
            <div class="row">
              <button type="button" class="btn" disabled={p.refreshing} onClick={p.onRefresh}>
                {p.refreshing ? 'Refreshing...' : 'Refresh rates'}
              </button>
            </div>
            {p.error && <p class="field-error">{p.error}</p>}

            <label class="field">
              <span class="field-label">
                Manual rate: 1 {home.code} = ? {currency.code}
              </span>
              <input
                class="search"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 26.1"
                value={manual}
                aria-invalid={manualBad}
                onInput={(e) => setManual((e.currentTarget as HTMLInputElement).value)}
              />
            </label>
            {manualBad && <p class="field-error">Enter a number above 0</p>}
            <div class="row">
              <button type="button" class="btn btn-primary" disabled={manualRate === null} onClick={() => manualRate !== null && p.onManual(manualRate)}>
                Save rate
              </button>
              <button
                type="button"
                class="btn"
                disabled={p.source !== 'manual'}
                onClick={() => {
                  p.onManual(null)
                  setManual('')
                }}
              >
                Use live rate
              </button>
            </div>
          </>
        )}
        <p class="muted">
          <a href={ATTRIBUTION_URL} target="_blank" rel="noopener">
            Rates by Exchange Rate API
          </a>
        </p>
      </section>

      {p.hasWallet && (
        <section class="settings-sec">
          <h3 class="guide-h">Low-cash warning for {currency.code}</h3>
          <label class="field">
            <span class="field-label">Warn below ({currency.symbol})</span>
            <input
              class="search"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder={`Default ${money(p.lowThreshold, currency.code)}`}
              value={low}
              aria-invalid={lowBad}
              onInput={(e) => setLow((e.currentTarget as HTMLInputElement).value)}
            />
          </label>
          {lowBad && <p class="field-error">Enter an amount above 0, or leave empty for the default</p>}
          <div class="row">
            <button
              type="button"
              class="btn btn-primary"
              disabled={lowBad}
              onClick={() => p.onLow(low.trim() === '' ? null : lowMinor)}
            >
              Save warning
            </button>
          </div>
        </section>
      )}
    </Sheet>
  )
}
