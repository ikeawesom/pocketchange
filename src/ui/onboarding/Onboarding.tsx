import { useEffect, useRef, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import { money } from '../../lib/money.ts'
import { tripHintCode } from '../../lib/payCurrency.ts'
import { suggestName, TRIP_NAME_MAX } from '../../trips/trips.ts'
import { rateFor } from '../../rates/rates.ts'
import { useAppRates, useAppState } from '../../state/AppState.tsx'
import { emptyWallet, isoDay, parseExchanged, proposeOpening, setCount, total } from '../../wallet/wallet.ts'
import { FieldError } from '../FieldError.tsx'
import { CountRows } from '../Stepper.tsx'
import './onboarding.css'

interface Props {
  /** Currency currently shown on Pay; behind the trip name hint. */
  payCode: string
  /** Called after the finish screen's Start, with the currency of the cash saved (null = none). */
  onDone: (cashCode: string | null) => void
}

type Step = 1 | 2 | 3 | 4

const TITLES: Record<Step, string> = {
  1: "Where's home?",
  2: 'Going somewhere?',
  3: 'Cash in your pocket?',
  4: 'Ready to travel',
}

const byCode = (code: string) => ALL_CURRENCIES.find((c) => c.code === code) ?? ALL_CURRENCIES[0]

/** First-run setup: 3 optional steps, then a finish card. Replaces the legacy sheet. */
export function Onboarding({ payCode, onDone }: Props) {
  const app = useAppState()
  const { cache, overrides } = useAppRates()
  const [step, setStep] = useState<Step>(1)
  const [tripName, setTripName] = useState('')
  const namePlaceholder = suggestName(tripHintCode(payCode, app.home), new Date()).slice(0, TRIP_NAME_MAX)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [tripMade, setTripMade] = useState<string | null>(null)
  const [error, setError] = useState('')
  // Follows the home currency until the user picks one.
  const [cashPick, setCashPick] = useState<string | null>(null)
  const cashCode = cashPick ?? app.home
  const [draft, setDraft] = useState(() => emptyWallet(isoDay(new Date())))
  const [amount, setAmount] = useState('')
  const [saved, setSaved] = useState<{ code: string; minor: number } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [step])

  const cash = byCode(cashCode)
  const draftTotal = total(draft, cash)
  const rate = rateFor(cashCode, app.home, cache, overrides).rate
  const canExchange = cashCode !== app.home && Number.isFinite(rate)
  const go = (s: Step) => {
    setError('')
    setStep(s)
  }

  const makeTrip = () => {
    if (tripMade !== null) return go(3)
    if (!tripName.trim()) return setError('Give the trip a name')
    try {
      app.createTrip({ name: tripName, start: start || undefined, end: end || undefined })
      setTripMade(tripName.trim())
      go(3)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the trip')
    }
  }

  const resetCash = () => {
    setDraft(emptyWallet(isoDay(new Date())))
    setAmount('')
  }

  const saveCash = () => {
    app.setWallet(cashCode, { ...draft, updatedOn: isoDay(new Date()) })
    setSaved({ code: cashCode, minor: draftTotal })
    go(4)
  }

  const finishing = step === 4
  return (
    <div class="onb" role="dialog" aria-modal="true" aria-labelledby="onb-title">
      {!finishing && (
        <header class="onb-head">
          <div class="onb-bar">
            {step > 1 ? (
              <button type="button" class="btn btn-ghost" onClick={() => go((step - 1) as Step)}>
                Back
              </button>
            ) : (
              <span />
            )}
            <span class="onb-count" aria-live="polite">
              {step} of 3
            </span>
            <button type="button" class="btn btn-ghost" onClick={() => go(4)}>
              Skip
            </button>
          </div>
          <div class="onb-progress" role="progressbar" aria-label="Setup progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}>
            {[1, 2, 3].map((n) => (
              <span key={n} class={`onb-seg${n <= step ? ' onb-seg-on' : ''}`} />
            ))}
          </div>
        </header>
      )}

      <div class={step === 3 ? 'onb-body onb-body-pinned' : 'onb-body'} key={step}>
        <h1 id="onb-title" class="onb-title" tabIndex={-1} ref={heading}>
          {TITLES[step]}
        </h1>

        {step === 1 && (
          <>
            <p class="fineprint">Prices abroad are shown in your home currency too.</p>
            <label class="field">
              <span class="field-label">Home currency</span>
              <select
                class="input"
                value={app.home}
                onChange={(e) => {
                  app.setHome((e.currentTarget as HTMLSelectElement).value)
                  if (cashPick === null) resetCash()
                }}
              >
                {ALL_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div class="actions">
              <button type="button" class="btn btn-primary" onClick={() => go(2)}>
                Next
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p class="fineprint">A trip keeps its payments together. Optional - you can add one later in Trips.</p>
            <label class="field">
              <span class="field-label">Trip name</span>
              <input
                class="input"
                type="text"
                maxLength={TRIP_NAME_MAX}
                autoComplete="off"
                aria-invalid={error ? 'true' : undefined}
                placeholder={namePlaceholder}
                value={tripMade ?? tripName}
                disabled={tripMade !== null}
                onInput={(e) => setTripName((e.currentTarget as HTMLInputElement).value)}
              />
            </label>
            <div class="onb-dates">
              <label class="field">
                <span class="field-label">Start (optional)</span>
                <input class="input" type="date" value={start} disabled={tripMade !== null} onInput={(e) => setStart((e.currentTarget as HTMLInputElement).value)} />
              </label>
              <label class="field">
                <span class="field-label">End (optional)</span>
                <input class="input" type="date" value={end} disabled={tripMade !== null} onInput={(e) => setEnd((e.currentTarget as HTMLInputElement).value)} />
              </label>
            </div>
            {error && <FieldError>{error}</FieldError>}
            <div class="actions">
              <button type="button" class="btn" onClick={() => go(3)}>
                Not now
              </button>
              <button type="button" class="btn btn-primary" onClick={makeTrip}>
                {tripMade !== null ? 'Next' : 'Create trip'}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div class="onb-scroll">
              <p class="fineprint">Tell the app which notes and coins you carry, and it will only suggest what you can hand over.</p>
              <label class="field">
                <span class="field-label">Currency</span>
                <select
                  class="input"
                  value={cashCode}
                  onChange={(e) => {
                    setCashPick((e.currentTarget as HTMLSelectElement).value)
                    resetCash()
                  }}
                >
                  {ALL_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} - {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {canExchange && (
                <label class="field">
                  <span class="field-label">{app.home} you exchanged (optional)</span>
                  <input
                    class="input"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="e.g. 300"
                    value={amount}
                    onInput={(e) => {
                      const v = (e.currentTarget as HTMLInputElement).value
                      setAmount(v)
                      const n = parseExchanged(v)
                      if (n !== null) setDraft(proposeOpening(n, rate, cash, isoDay(new Date())))
                    }}
                  />
                </label>
              )}
              <CountRows currency={cash} counts={draft.counts} onChange={(v, c) => setDraft(setCount(draft, v, c))} />
            </div>
            <div class="actions onb-foot">
              <button type="button" class="btn" onClick={() => go(4)}>
                Not now
              </button>
              <button type="button" class="btn btn-primary" disabled={draftTotal === 0} onClick={saveCash}>
                Save cash{draftTotal > 0 ? ` - ${money(draftTotal, cashCode)}` : ''}
              </button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <section class="onb-stamp" aria-label="Setup summary">
              <p class="onb-stamp-mark">Ready to travel</p>
              <dl class="onb-sum">
                <dt>Home</dt>
                <dd>{app.home}</dd>
                <dt>Trip</dt>
                <dd>{tripMade ?? 'No trip'}</dd>
                <dt>Cash</dt>
                <dd>{saved && saved.minor > 0 ? money(saved.minor, saved.code) : 'Not tracking cash'}</dd>
              </dl>
            </section>
            <p class="fineprint">Change any of this later in Trips, Wallet and Settings.</p>
            <div class="actions">
              <button type="button" class="btn btn-primary" onClick={() => onDone(saved?.code ?? null)}>
                Start
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
