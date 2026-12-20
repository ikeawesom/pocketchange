// Trips tab: list, new/edit sheet and trip detail. Navigates via navigate().
import { useRef, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import { useAppState } from '../../state/AppState.tsx'
import { isString, readJSON } from '../../lib/storage.ts'
import { money } from '../../lib/money.ts'
import { CATEGORY_LABEL } from '../../model/types.ts'
import type { Trip } from '../../model/types.ts'
import { suggestName, TRIP_NAME_MAX } from '../../trips/trips.ts'
import { navigate } from '../../lib/router.ts'
import { AppBar } from '../AppBar.tsx'
import { Screen } from '../Screen.tsx'
import { Edit, PlusIcon, SuitcaseIcon, Trash } from '../Icons.tsx'
import { Sheet, useSheetClose } from '../Sheet.tsx'
import { EmptyState } from '../EmptyState.tsx'
import { FieldError } from '../FieldError.tsx'
import { PaymentList } from '../wallet/PaymentList.tsx'
import { TripStats } from './TripStats.tsx'
import { localSpend } from './localSpend.ts'
import { dayOf, formatTripDates, lastDayTotals, paymentsFor, sortTripsNewestFirst, spendSummary, topCategory } from './tripView.ts'
import './trips.css'

const go = (path: string) => navigate(path)

const exponentOf = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)?.minorUnits ?? 2
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const figure = (total: number, partial: boolean, home: string) => `${partial ? '≈ ' : ''}${money(total, home)}`

/** Real radio button (44px hit area) for the active-trip choice; the visual ring is the shared `.radio`. */
function TripRadio({ trip, active, tourKey }: { trip: Trip | null; active: boolean; tourKey?: string }) {
  const { setActiveTrip } = useAppState()
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={active ? `${trip?.name ?? 'No trip'} is the active trip` : `Make ${trip?.name ?? 'No trip'} the active trip`}
      class="trips-radio"
      data-tour={tourKey}
      onClick={() => !active && setActiveTrip(trip?.id ?? null)}
    >
      <span class="radio" aria-hidden="true" />
    </button>
  )
}

function Pills({ trip, max }: { trip: Trip | null; max?: number }) {
  if (!trip || trip.currencies.length === 0) return null
  const shown = max ? trip.currencies.slice(0, max) : trip.currencies
  const more = trip.currencies.length - shown.length
  return (
    <>
      {shown.map((c) => (
        <span key={c} class="trips-pill">
          {c}
        </span>
      ))}
      {more > 0 && <span class="trips-pill">+{more}</span>}
    </>
  )
}

function useSummary(tripId: string | null) {
  const { history, home } = useAppState()
  const items = paymentsFor(history, tripId)
  return { items, ...spendSummary(items, home, exponentOf) }
}

function HeroCard({ trip, tourKey }: { trip: Trip; tourKey?: string }) {
  const { home } = useAppState()
  const { items, total, partial, count } = useSummary(trip.id)
  const dates = formatTripDates(trip.start, trip.end)
  const top = topCategory(items, home, exponentOf)
  const bars = lastDayTotals(items, home, exponentOf, { end: dayOf(Date.now()) })
  // Bar scale: floor of 3x the smallest non-zero day (min 1), so a lone payment tops out at ~33% of the
  // track instead of filling it; with several days the tallest bar still reaches full height.
  const nonZero = bars.filter((v) => v > 0)
  const max = Math.max(1, ...bars, nonZero.length ? Math.min(...nonZero) * 3 : 1)
  const hasCategory = items.some((p) => p.category)
  return (
    <article class="trips-hero">
      <button type="button" class="trips-open" onClick={() => go(`#/trips/${trip.id}`)} aria-label={`Open ${trip.name}`}>
        <span class="trips-hero-name">{trip.name}</span>
        {dates && <span class="trips-muted">{dates}</span>}
        {trip.currencies.length > 0 && (
          <span class="trips-pills">
            <Pills trip={trip} />
          </span>
        )}
        <span class="trips-figure-row">
          <span class="trips-figure">{figure(total, partial, home)}</span>
          <span class="trips-muted">{plural(count, 'payment', 'payments')}</span>
        </span>
        {count > 0 && (
          <span class="trips-hero-foot">
            {top && hasCategory ? (
              <span class="trips-top">
                <span class="trips-caps">Top category</span>
                <span class="trips-top-val">
                  {CATEGORY_LABEL[top.category]} · {top.share}%
                </span>
              </span>
            ) : (
              <span />
            )}
            <span class="trips-bars" role="img" aria-label="Spending over the last 7 days">
              {bars.map((v, i) => (
                <span key={i} class={v > 0 ? 'trips-bar is-on' : 'trips-bar'} style={{ height: `${v > 0 ? Math.max(6, Math.round((v / max) * 36)) : 4}px` }} />
              ))}
            </span>
          </span>
        )}
      </button>
      <div class="trips-hero-radio">
        <TripRadio trip={trip} active tourKey={tourKey} />
      </div>
    </article>
  )
}

function TripRow({ trip, active, tourKey }: { trip: Trip | null; active: boolean; tourKey?: string }) {
  const { home } = useAppState()
  const { total, partial, count } = useSummary(trip?.id ?? null)
  const dates = trip ? formatTripDates(trip.start, trip.end) : ''
  const sub = count === 0 ? 'No payments yet' : [dates, plural(count, 'payment', 'payments')].filter(Boolean).join(' · ')
  return (
    <article class="trips-row">
      <button type="button" class="trips-open trips-row-open" onClick={() => go(`#/trips/${trip?.id ?? 'none'}`)} aria-label={`Open ${trip?.name ?? 'No trip'}`}>
        <span class="trips-row-text">
          <span class="trips-row-line">
            <span class="trips-row-name">{trip?.name ?? 'No trip'}</span>
            <Pills trip={trip} max={1} />
          </span>
          <span class="trips-muted">{sub}</span>
        </span>
        {count > 0 && <span class="trips-row-spent">{figure(total, partial, home)}</span>}
      </button>
      <TripRadio trip={trip} active={active} tourKey={tourKey} />
    </article>
  )
}

/** Hands the Sheet's animated close to the parent (the Sheet's context is only readable inside it). */
function CloseBridge({ to }: { to: { current: (after?: () => void) => void } }) {
  to.current = useSheetClose()
  return null
}

function TripSheet({ trip, onClose }: { trip: Trip | null; onClose: () => void }) {
  const app = useAppState()
  const close = useRef<(after?: () => void) => void>(() => onClose())
  const [name, setName] = useState(trip?.name ?? '')
  const placeholder = suggestName(readJSON('currency', isString, 'THB'), new Date()).slice(0, TRIP_NAME_MAX)
  const [start, setStart] = useState(trip?.start ?? '')
  const [end, setEnd] = useState(trip?.end ?? '')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: Event) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give the trip a name')
    try {
      if (trip) {
        app.updateTrip(trip.id, { name, start: start || undefined, end: end || undefined })
        app.toast('Trip saved')
      } else {
        const input: { name: string; start?: string; end?: string } = { name }
        if (start) input.start = start
        if (end) input.end = end
        const id = app.createTrip(input)
        go(`#/trips/${id}`)
      }
      close.current()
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
        <div class="actions">
          <button type="submit" form="trip-form" class="btn btn-primary">
            {trip ? 'Save' : 'Create'}
          </button>
        </div>
      }
    >
      <CloseBridge to={close} />
      <form id="trip-form" class="trips-form" noValidate onSubmit={submit}>
        <label class="field">
          <span class="field-label">Name</span>
          <input
            class="input"
            type="text"
            value={name}
            placeholder={trip ? undefined : placeholder}
            maxLength={TRIP_NAME_MAX}
            required
            aria-invalid={error ? 'true' : undefined}
            onInput={(e) => {
              setName((e.target as HTMLInputElement).value)
              setError(null)
            }}
          />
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
        {error && <FieldError>{error}</FieldError>}
      </form>
    </Sheet>
  )
}

function Detail({ tripId }: { tripId: string }) {
  const app = useAppState()
  const isNone = tripId === 'none'
  const trip = isNone ? null : (app.trips.find((t) => t.id === tripId) ?? null)
  const { items, total, partial, count } = useSummary(trip?.id ?? null)
  const local = localSpend(items)
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (!isNone && !trip) {
    go('#/trips')
    return null
  }
  const active = app.activeTrip === (trip?.id ?? null)
  const dates = trip ? formatTripDates(trip.start, trip.end) : ''

  return (
    <Screen
      class="trips-screen"
      bar={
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
      }
    >
      {confirming && trip && (
        <div class="trips-confirm" role="alertdialog" aria-label="Confirm delete">
          <p>Delete this trip? Its payments move to No trip. Your cash is not changed.</p>
          <div class="actions">
            <button type="button" class="btn" onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button
              type="button"
              class="btn btn-danger"
              onClick={() => {
                app.deleteTrip(trip.id)
                go('#/trips')
              }}
            >
              Delete trip
            </button>
          </div>
        </div>
      )}
      <section class={active ? 'trips-hero trips-summary' : 'trips-hero trips-summary is-idle'} aria-label="Spent">
        <div class="trips-hero-radio">
          <TripRadio trip={trip} active={active} />
        </div>
        <span class="trips-caps">{active ? 'Active trip' : 'Set as active trip'}</span>
        {(dates || (trip && trip.currencies.length > 0)) && (
          <span class="trips-meta">
            {dates && <span class="trips-muted">{dates}</span>}
            <Pills trip={trip} />
          </span>
        )}
        <div class="trips-figure-row">
          <span class="trips-figure">{money(total, app.home)}</span>
          <span class="trips-muted">{plural(count, 'payment', 'payments')}</span>
        </div>
        {local.length > 0 && (
          <span class="trips-muted trips-local">{local.map((l) => money(l.spent, l.currency)).join(' · ')}</span>
        )}
        {partial && <p class="fineprint">Some payments have no exchange rate and are not included.</p>}
      </section>
      {items.length === 0 ? (
        <EmptyState icon={<SuitcaseIcon />} title="No payments yet" text="Payments you mark as paid while this trip is active show up here." />
      ) : (
        <>
          <TripStats items={items} home={app.home} start={trip?.start} end={trip?.end} />
          <h2 class="trips-sub">Payments</h2>
          <PaymentList items={items} showTrip={false} hideEmpty />
        </>
      )}
      <p class="fineprint trips-promo">
        Splitting costs with friends? Try{' '}
        <a href="https://howmuch.ikelim.dev" target="_blank" rel="noopener">
          HowMuch
        </a>
      </p>
      {editing && trip && <TripSheet trip={trip} onClose={() => setEditing(false)} />}
    </Screen>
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
  const all = spendSummary(app.history, app.home, exponentOf)
  const empty = app.trips.length === 0 && noTripCount === 0
  const showNone = noTripCount > 0 || app.activeTrip === null

  return (
    <Screen
      class="trips-screen"
      bar={
        <AppBar
          title="Trips"
          right={
            <button type="button" class="icon-btn" aria-label="New trip" data-tour="trips-new" onClick={() => setCreating(true)}>
              <PlusIcon />
            </button>
          }
        />
      }
    >
      {empty ? (
        <EmptyState
          icon={<SuitcaseIcon />}
          title="No trips yet"
          text="Planning a trip? Create one to keep its spending together."
          action={
            <div class="actions">
              <button type="button" class="btn btn-primary" onClick={() => setCreating(true)}>
                New trip
              </button>
            </div>
          }
        />
      ) : (
        <>
          {all.count > 0 && (
            <div class="trips-total">
              <span class="trips-total-label">Total spent</span>
              <span class="trips-total-fig">{figure(all.total, all.partial, app.home)}</span>
              <span class="trips-muted trips-total-meta">
                {plural(app.trips.length, 'trip', 'trips')} · {plural(all.count, 'payment', 'payments')}
              </span>
            </div>
          )}
          <div role="group" aria-label="Active trip" class="trips-list">
            {activeTrip && <HeroCard trip={activeTrip} tourKey="trips-active" />}
            {others.map((t) => (
              <TripRow key={t.id} trip={t} active={false} />
            ))}
            {showNone && <TripRow trip={null} active={app.activeTrip === null} tourKey={activeTrip ? undefined : 'trips-active'} />}
          </div>
        </>
      )}
      {creating && <TripSheet trip={null} onClose={() => setCreating(false)} />}
    </Screen>
  )
}
