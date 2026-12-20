import type { Currency } from '../data/schema.ts'
import { AppBar } from './AppBar.tsx'
import { ChevronDown, Guide } from './Icons.tsx'
import { TripSwitchButton } from './TripSwitch.tsx'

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
        <TripSwitchButton
          label={tripName ?? 'No trip'}
          isNone={tripName === null}
          ariaLabel={`Active trip: ${tripName ?? 'No trip'}. Switch trip`}
          onClick={() => onOpen('trips')}
        />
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
