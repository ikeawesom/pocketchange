import { useState } from 'preact/hooks'
import type { Currency } from '../data/schema.ts'
import { Sheet } from './Sheet.tsx'

interface Props {
  currencies: Currency[]
  current: string
  onPick: (code: string) => void
  onClose: () => void
}

export function CurrencySheet({ currencies, current, onPick, onClose }: Props) {
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const shown = needle
    ? currencies.filter((c) => c.code.toLowerCase().includes(needle) || c.name.toLowerCase().includes(needle))
    : currencies

  return (
    <Sheet id="currency" title="Choose currency" onClose={onClose}>
      <input
        type="search"
        class="search"
        placeholder="Search code or name"
        aria-label="Search currencies"
        value={q}
        onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)}
      />
      <ul class="list">
        {shown.map((c) => (
          <li key={c.code}>
            <button
              type="button"
              class="list-item"
              aria-current={c.code === current ? 'true' : undefined}
              onClick={() => onPick(c.code)}
            >
              <span class="list-code">{c.code}</span>
              <span class="list-name">{c.name}</span>
              <span class="list-symbol">{c.symbol}</span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li class="list-empty">No currency matches "{q}"</li>}
      </ul>
    </Sheet>
  )
}
