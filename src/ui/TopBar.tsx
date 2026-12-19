import type { Currency } from '../data/schema.ts'
import { navigate } from '../lib/router.ts'
import { AppBar } from './AppBar.tsx'
import { ChevronDown, Guide } from './Icons.tsx'

interface Props {
  currency: Currency
  /** Active trip name; null = "No trip". */
  tripName: string | null
  onOpen: (sheet: 'currency' | 'guide') => void
}

/** Pay header: shared title bar (guide on the right), then the currency button and active trip pill. */
export function TopBar({ currency, tripName, onOpen }: Props) {
  return (
    <>
      <AppBar
        title="Pay"
        right={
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
        }
      />
      <div class="pay-sub">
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
        <a
          class="trip-link"
          href="#/trips"
          aria-label={`Active trip: ${tripName ?? 'No trip'}. Open trips`}
          onClick={(e) => {
            e.preventDefault()
            navigate('#/trips')
          }}
        >
          <span class={`trip-stamp${tripName === null ? ' trip-stamp-none' : ''}`}>{tripName ?? 'No trip'}</span>
        </a>
      </div>
    </>
  )
}
