import type { Currency } from '../data/schema.ts'
import { AppBar } from './AppBar.tsx'
import { ChevronDown, Guide, SwitchIcon } from './Icons.tsx'

interface Props {
  currency: Currency
  /** Active trip name; null = "No trip". */
  tripName: string | null
  onOpen: (sheet: 'currency' | 'guide' | 'trips') => void
}

/** Pay header: no title. Trip switcher on the left; currency dropdown and guide on the right. */
export function TopBar({ currency, tripName, onOpen }: Props) {
  return (
    <AppBar
      left={
        <button
          type="button"
          class="trip-switch"
          aria-haspopup="dialog"
          aria-label={`Active trip: ${tripName ?? 'No trip'}. Switch trip`}
          onClick={() => onOpen('trips')}
        >
          <span class={`trip-switch-name${tripName === null ? ' is-none' : ''}`}>{tripName ?? 'No trip'}</span>
          <SwitchIcon />
        </button>
      }
      right={
        <>
          <button
            type="button"
            class="currency-btn"
            data-tour="pay-currency"
            aria-haspopup="dialog"
            aria-label={`Currency: ${currency.name} (${currency.code}). Change`}
            onClick={() => onOpen('currency')}
          >
            <span class="currency-code">{currency.code}</span>
            <ChevronDown />
          </button>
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
        </>
      }
    />
  )
}
