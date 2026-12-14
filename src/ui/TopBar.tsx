import type { Currency } from '../data/schema.ts'
import { ChevronDown, Guide } from './Icons.tsx'

interface Props {
  currency: Currency
  /** Active trip name; null = "No trip". */
  tripName: string | null
  onOpen: (sheet: 'currency' | 'guide') => void
}

/** Pay header: currency selector, active trip pill, notes and coins guide. */
export function TopBar({ currency, tripName, onOpen }: Props) {
  return (
    <header class="topbar">
      <button
        type="button"
        class="currency-btn"
        data-tour="pay-currency"
        aria-haspopup="dialog"
        aria-label={`Currency: ${currency.name} (${currency.code}). Change`}
        onClick={() => onOpen('currency')}
      >
        <span class="currency-code">{currency.code}</span>
        <span class="currency-name">{currency.name}</span>
        <ChevronDown />
      </button>
      <div class="topbar-actions">
        <a class="trip-link" href="#/trips" data-tour="pay-trip" aria-label={`Active trip: ${tripName ?? 'No trip'}. Open trips`}>
          <span class={`trip-stamp${tripName === null ? ' trip-stamp-none' : ''}`}>{tripName ?? 'No trip'}</span>
        </a>
        <button
          type="button"
          class="icon-btn"
          data-tour="pay-guide"
          aria-label="Notes and coins guide"
          aria-haspopup="dialog"
          onClick={() => onOpen('guide')}
        >
          <Guide />
        </button>
      </div>
    </header>
  )
}
