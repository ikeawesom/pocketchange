// Trips tab: list, new/edit sheet and trip detail. Navigates via navigate().
import { useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import { useAppState } from '../../state/AppState.tsx'
import { isString, readJSON } from '../../lib/storage.ts'
import { money } from '../../lib/money.ts'
import type { CurrencyTotal, Trip } from '../../model/types.ts'
import { suggestName, tripTotals, TRIP_NAME_MAX } from '../../trips/trips.ts'
import { navigate } from '../../lib/router.ts'
import { AppBar } from '../AppBar.tsx'
import { Edit, PlusIcon, Trash } from '../Icons.tsx'
import { Sheet } from '../Sheet.tsx'
import { PaymentList } from '../wallet/PaymentList.tsx'
import { TripStats } from './TripStats.tsx'
import { formatTripDates, paymentsFor, sortTripsNewestFirst, sumHomeEq } from './tripView.ts'
import './trips.css'

const go = (path: string) => navigate(path)

function useTotals(tripId: string | null): CurrencyTotal[] {
  const { history, home } = useAppState()
  const exp = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)?.minorUnits ?? 2
  const homeCur = { code: home, minorUnits: exp(home) }
  return tripTotals(history, tripId === null ? { kind: 'none' } : { kind: 'trip', id: tripId }, exp, homeCur)
}

function Totals({ totals }: { totals: CurrencyTotal[] }) {
  const { home } = useAppState()
  if (totals.length === 0) return <p class="trips-muted">No payments yet</p>
  const eq = sumHomeEq(totals)
  return (
    <ul class="trips-totals">
      {totals.map((t) => (
        <li key={t.currency}>
          <span class="trips-total-main">{money(t.spent, t.currency)}</span>
          {t.currency !== home && t.homeEq !== null && <span class="trips-total-eq"> ≈ {money(t.homeEq, home)}</span>}
        </li>
      ))}
      {totals.length > 1 && eq !== null && (
        <li class="trips-total-sum">
          <span class="trips-total-main">Total ≈ {money(eq, home)}</span>
        </li>
      )}
    </ul>
  )
}

function TripCard({ trip, active, tourKey }: { trip: Trip | null; active: boolean; tourKey?: string }) {
  const { setActiveTrip } = useAppState()
  const totals = useTotals(trip?.id ?? null)
  const count = totals.reduce((n, t) => n + t.count, 0)
  const dates = trip ? formatTripDates(trip.start, trip.end) : ''
  const id = trip?.id ?? 'none'
  return (
    <article class={active ? 'trips-card trips-card-active' : 'trips-card'} data-tour={tourKey}>
      <button type="button" class="trips-open" onClick={() => go(`#/trips/${id}`)} aria-label={`Open ${trip?.name ?? 'No trip'}`}>
        <span class="trips-head">
          <span class="trips-name">{trip?.name ?? 'No trip'}</span>
          {active && <span class="trips-stamp">Active</span>}
        </span>
        {dates && <span class="trips-dates">{dates}</span>}
        {trip && trip.currencies.length > 0 && <span class="trips-codes">{trip.currencies.join(' · ')}</span>}
        {count > 0 && (
          <span class="trips-count">
            {count} {count === 1 ? 'payment' : 'payments'}
          </span>
        )}
      </button>
      <Totals totals={totals} />
      {!active && (
        <button type="button" class="btn trips-set" onClick={() => setActiveTrip(trip?.id ?? null)}>
          Set active
        </button>
      )}
    </article>
  )
}

function TripSheet({ trip, onClose }: { trip: Trip | null; onClose: () => void }) {
  const app = useAppState()
  const [name, setName] = useState(() => {
    if (trip) return trip.name
    const code = readJSON('currency', isString, 'THB')
    return suggestName(code, new Date()).slice(0, TRIP_NAME_MAX)
  })
  const [start, setStart] = useState(trip?.start ?? '')
  const [end, setEnd] = useState(trip?.end ?? '')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: Event) => {
    e.preventDefault()
    try {
      if (trip) {
        app.updateTrip(trip.id, { name, start: start || undefined, end: end || undefined })
      } else {
        const input: { name: string; start?: string; end?: string } = { name }
        if (start) input.start = start
        if (end) input.end = end
        const id = app.createTrip(input)
        go(`#/trips/${id}`)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the trip')
    }
  }

  return (
    <Sheet
      id="trip-sheet"
      title={trip ? 'Edit trip' : 'New trip'}
      onClose={onClose}
      footer={
        <button type="submit" form="trip-form" class="btn btn-primary btn-block">
          {trip ? 'Save' : 'Create'}
        </button>
      }
    >
      <form id="trip-form" class="trips-form" onSubmit={submit}>
        <label class="field">
          <span class="field-label">Name</span>
          <input class="input" type="text" value={name} maxLength={TRIP_NAME_MAX} required onInput={(e) => setName((e.target as HTMLInputElement).value)} />
        </label>
        <div class="trips-dates-grid">
          <label class="field">
            <span class="field-label">Start date (optional)</span>
            <input class="input" type="date" value={start} onInput={(e) => setStart((e.target as HTMLInputElement).value)} />
          </label>
          <label class="field">
            <span class="field-label">End date (optional)</span>
            <input class="input" type="date" value={end} onInput={(e) => setEnd((e.target as HTMLInputElement).value)} />
          </label>
        </div>
        {error && (
          <p class="field-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Sheet>
  )
}

function Detail({ tripId }: { tripId: string }) {
  const app = useAppState()
  const isNone = tripId === 'none'
  const trip = isNone ? null : (app.trips.find((t) => t.id === tripId) ?? null)
  const totals = useTotals(trip?.id ?? null)
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (!isNone && !trip) {
    go('#/trips')
    return null
  }
  const active = app.activeTrip === (trip?.id ?? null)
  const items = paymentsFor(app.history, trip?.id ?? null)

  const homeTotal = totals.reduce((n, t) => n + (t.homeEq ?? 0), 0)
  const partial = totals.some((t) => t.homeEq === null)
  const dates = trip ? formatTripDates(trip.start, trip.end) : ''

  return (
    <main class="trips-screen">
      <AppBar
        title={trip?.name ?? 'No trip'}
        onBack={() => go('#/trips')}
        right={
          trip && (
            <>
              <button type="button" class="icon-btn" aria-label="Edit trip" onClick={() => setEditing(true)}>
                <Edit />
              </button>
              <button type="button" class="icon-btn" aria-label="Delete trip" onClick={() => setConfirming(true)}>
                <Trash />
              </button>
            </>
          )
        }
      />
      {(dates || (trip && trip.currencies.length > 0) || active) && (
        <p class="trips-meta">
          {active && <span class="trips-stamp">Active</span>}
          {dates && <span class="trips-dates">{dates}</span>}
          {trip && trip.currencies.length > 0 && <span class="trips-codes">{trip.currencies.join(' · ')}</span>}
        </p>
      )}
      {!active && (
        <button type="button" class="btn trips-set" onClick={() => app.setActiveTrip(trip?.id ?? null)}>
          Set active
        </button>
      )}
      {confirming && trip && (
        <div class="trips-confirm" role="alertdialog" aria-label="Confirm delete">
          <p>Delete this trip? Its payments move to No trip. Your cash is not changed.</p>
          <div class="row">
            <button type="button" class="btn btn-danger" onClick={() => { app.deleteTrip(trip.id); go('#/trips') }}>
              Delete trip
            </button>
            <button type="button" class="btn" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <section class="receipt trips-spent" aria-label="Spent">
        <span class="caps">Spent</span>
        <div class="big-figure">{money(homeTotal, app.home)}</div>
        {partial && <p class="fineprint">Some payments have no exchange rate and are not included.</p>}
      </section>
      {items.length > 0 && <TripStats items={items} home={app.home} start={trip?.start} end={trip?.end} />}
      <h2 class="trips-sub">Payments</h2>
      <PaymentList items={items} showTrip={false} />
      <p class="fineprint trips-promo">
        Splitting costs with friends? Try{' '}
        <a href="https://howmuch.ikelim.dev" target="_blank" rel="noopener">
          HowMuch
        </a>
      </p>
      {editing && trip && <TripSheet trip={trip} onClose={() => setEditing(false)} />}
    </main>
  )
}

export function TripsScreen({ tripId }: { tripId: string | null }) {
  const app = useAppState()
  const [creating, setCreating] = useState(false)
  if (tripId !== null) return <Detail tripId={tripId} />

  const sorted = sortTripsNewestFirst(app.trips)
  const activeTrip = sorted.find((t) => t.id === app.activeTrip) ?? null
  const others = sorted.filter((t) => t.id !== app.activeTrip)
  const noTripCount = paymentsFor(app.history, null).length

  return (
    <main class="trips-screen">
      <AppBar
        title="Trips"
        right={
          <button type="button" class="icon-btn" aria-label="New trip" data-tour="trips-new" onClick={() => setCreating(true)}>
            <PlusIcon />
          </button>
        }
      />
      {app.trips.length === 0 && noTripCount === 0 && (
        <p class="trips-empty">Planning a trip? Create one to keep its spending together.</p>
      )}
      {activeTrip && <TripCard trip={activeTrip} active tourKey="trips-active" />}
      {others.map((t) => (
        <TripCard key={t.id} trip={t} active={false} />
      ))}
      <TripCard trip={null} active={app.activeTrip === null} tourKey="trips-none" />
      {creating && <TripSheet trip={null} onClose={() => setCreating(false)} />}
    </main>
  )
}
