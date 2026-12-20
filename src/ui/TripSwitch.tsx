import type { TripFilter } from '../model/types.ts'
import { useAppState } from '../state/AppState.tsx'
import { SwitchIcon } from './Icons.tsx'
import { formatTripDates, sortTripsNewestFirst } from './trips/tripView.ts'
import './TripSwitch.css'

export type TripPick = string | null | 'all'

/** Map a picker value to the history filter: 'all' / null (no trip) / trip id. */
export function pickToFilter(v: TripPick): TripFilter {
  return v === 'all' ? { kind: 'all' } : v === null ? { kind: 'none' } : { kind: 'trip', id: v }
}

export function filterToPick(f: TripFilter): TripPick {
  return f.kind === 'all' ? 'all' : f.kind === 'none' ? null : f.id
}

interface ButtonProps {
  label: string
  isNone: boolean
  ariaLabel: string
  onClick: () => void
  tourKey?: string
  /** Sits in the page body rather than the app bar. */
  inline?: boolean
}

/** The shared trip switcher pill: trip name + switch icon. */
export function TripSwitchButton({ label, isNone, ariaLabel, onClick, tourKey, inline }: ButtonProps) {
  return (
    <button
      type="button"
      class={`trip-switch${inline ? ' is-inline' : ''}`}
      data-tour={tourKey}
      aria-haspopup="dialog"
      aria-label={ariaLabel}
      onClick={onClick}
    >
      <span class={`trip-switch-name${isNone ? ' is-none' : ''}`}>{label}</span>
      <SwitchIcon />
    </button>
  )
}

interface ListProps {
  value: TripPick
  onPick: (v: TripPick) => void
  includeAll?: boolean
  ariaLabel: string
}

/** The shared radio list of trips. Presentational: the caller decides what picking does. */
export function TripPickList({ value, onPick, includeAll, ariaLabel }: ListProps) {
  const app = useAppState()
  const row = (id: TripPick, name: string, meta: string) => (
    <li key={id ?? 'none'}>
      <button
        type="button"
        role="radio"
        aria-checked={value === id}
        class="trip-pick-row"
        onClick={() => onPick(id)}
      >
        <span class="radio" aria-hidden="true" />
        <span class="trip-pick-text">
          <span class="trip-pick-name">{name}</span>
          {meta && <span class="trip-pick-meta">{meta}</span>}
        </span>
      </button>
    </li>
  )
  return (
    <ul class="trip-pick plain" role="radiogroup" aria-label={ariaLabel}>
      {includeAll && row('all', 'All trips', '')}
      {row(null, 'No trip', '')}
      {sortTripsNewestFirst(app.trips).map((t) =>
        row(t.id, t.name, [formatTripDates(t.start, t.end), t.currencies.join(' ')].filter(Boolean).join(' - ')),
      )}
    </ul>
  )
}
