import { navigate } from '../lib/router.ts'
import { useAppState } from '../state/AppState.tsx'
import { Sheet, useSheetClose } from './Sheet.tsx'
import { formatTripDates, sortTripsNewestFirst } from './trips/tripView.ts'

interface Props {
  onClose: () => void
}

function Body() {
  const app = useAppState()
  const close = useSheetClose()
  const pick = (id: string | null) => {
    app.setActiveTrip(id)
    close()
  }
  const row = (id: string | null, name: string, meta: string) => (
    <li key={id ?? 'none'}>
      <button
        type="button"
        role="radio"
        aria-checked={app.activeTrip === id}
        class="trip-pick-row"
        onClick={() => pick(id)}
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
    <ul class="trip-pick plain" role="radiogroup" aria-label="Active trip">
      {row(null, 'No trip', '')}
      {sortTripsNewestFirst(app.trips).map((t) =>
        row(t.id, t.name, [formatTripDates(t.start, t.end), t.currencies.join(' ')].filter(Boolean).join(' - ')),
      )}
    </ul>
  )
}

function Foot({ onClose }: Props) {
  const close = useSheetClose()
  return (
    <div class="actions">
      <button type="button" class="btn btn-primary" onClick={() => close(() => { onClose(); navigate('#/trips') })}>
        New trip
      </button>
    </div>
  )
}

export function TripPickerSheet({ onClose }: Props) {
  return (
    <Sheet id="trips" title="Active trip" onClose={onClose} footer={<Foot onClose={onClose} />}>
      <Body />
    </Sheet>
  )
}
