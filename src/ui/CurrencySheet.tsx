import { useState } from 'preact/hooks'
import type { Currency } from '../data/schema.ts'
import { Sheet } from './Sheet.tsx'

interface Props {
  currencies: Currency[]
  current: string
  /** Currency codes of the active trip, shown first. */
  tripCodes?: string[]
  onPick: (code: string) => void
  onClose: () => void
}

export function CurrencySheet({ currencies, current, tripCodes = [], onPick, onClose }: Props) {
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const match = (c: Currency) =>
    !needle || c.code.toLowerCase().includes(needle) || c.name.toLowerCase().includes(needle)
  const trip = tripCodes
    .map((code) => currencies.find((c) => c.code === code))
    .filter((c): c is Currency => c !== undefined && match(c))
  const all = currencies.filter(match)

  const row = (c: Currency) => (
    <li key={c.code}>
      <button type="button" class="list-item" aria-current={c.code === current ? 'true' : undefined} onClick={() => onPick(c.code)}>
        <span class="list-code">{c.code}</span>
        <span class="list-name">{c.name}</span>
        <span class="list-symbol">{c.symbol}</span>
      </button>
    </li>
  )

  return (
    <Sheet id="currency" title="Select currency" onClose={onClose}>
      <input
        type="search"
        class="search"
        placeholder="Search code or name"
        aria-label="Search currencies"
        value={q}
        onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)}
      />
      {trip.length > 0 && (
        <section>
          <h3 class="list-h">This trip</h3>
          <ul class="list">{trip.map(row)}</ul>
        </section>
      )}
      <section>
        <h3 class="list-h">All currencies</h3>
        <ul class="list">
          {all.map(row)}
          {all.length === 0 && <li class="list-empty">No currency matches "{q}"</li>}
        </ul>
      </section>
    </Sheet>
  )
}
