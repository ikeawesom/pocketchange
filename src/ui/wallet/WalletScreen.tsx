import { useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import type { Currency } from '../../data/schema.ts'
import { filterHistory } from '../../history/history.ts'
import { money } from '../../lib/money.ts'
import { isBool, isString, readJSON, writeJSON } from '../../lib/storage.ts'
import type { TripFilter } from '../../model/types.ts'
import { rateFor, toHome } from '../../rates/rates.ts'
import { useAppRates, useAppState } from '../../state/AppState.tsx'
import { tripTotals } from '../../trips/trips.ts'
import { defaultLowThreshold, isLow, isoDay, pieceCounts, total } from '../../wallet/wallet.ts'
import { Chip } from '../Chip.tsx'
import { ChevronDown } from '../Icons.tsx'
import { Sheet } from '../Sheet.tsx'
import { EditWalletSheet } from './EditWalletSheet.tsx'
import { TopUpSheet } from './TopUpSheet.tsx'
import { PaymentList } from './PaymentList.tsx'
import { sortWalletCodes } from './walletView.ts'
import './wallet.css'

interface Props {
  segment: 'holding' | 'history'
}

const TIP = 'tip.walletShared'
const byCode = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)

export function WalletScreen({ segment }: Props) {
  return (
    <main class="wl-screen">
      <h1 class="wl-title">Wallet</h1>
      <div
        class="segmented"
        role="radiogroup"
        aria-label="Wallet view"
        data-tour="wallet-segments"
        style={{ '--n': 2, '--i': segment === 'holding' ? 0 : 1 }}
        onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
          e.preventDefault()
          const next = segment === 'holding' ? 'history' : 'holding'
          location.hash = '#/wallet/' + next
          ;(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=radio]')[next === 'holding' ? 0 : 1]?.focus()
        }}
      >
        <span class="segment-pill" aria-hidden="true" />
        {(['holding', 'history'] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={segment === s}
            tabIndex={segment === s ? 0 : -1}
            class="segment"
            onClick={() => (location.hash = '#/wallet/' + s)}
          >
            <span class="segment-name">{s === 'holding' ? 'Holding' : 'History'}</span>
          </button>
        ))}
      </div>
      {segment === 'holding' ? <Holding /> : <HistoryView />}
    </main>
  )
}

function Holding() {
  const { home, wallets, setWallet, lowCash, setLowCash } = useAppState()
  const { cache, overrides } = useAppRates()
  const [editing, setEditing] = useState<string | null>(null)
  const [topping, setTopping] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [tipGone, setTipGone] = useState(() => readJSON(TIP, isBool, false))
  const payCode = readJSON('currency', isString, '')
  const homeCur = byCode(home) ?? ALL_CURRENCIES[0]
  const codes = sortWalletCodes(wallets, payCode).filter((c) => byCode(c))
  const today = isoDay(new Date())

  const topCur = topping ? byCode(topping) : undefined
  const editCur = editing ? byCode(editing) : undefined
  const rateOf = (code: string) => rateFor(code, home, cache, overrides).rate

  const card = (cur: Currency, first: boolean) => {
    const w = wallets[cur.code]
    const sum = total(w, cur)
    const threshold = lowCash[cur.code] ?? defaultLowThreshold(cur)
    const conv = cur.code !== home ? toHome(sum, cur.minorUnits, rateOf(cur.code), homeCur.minorUnits) : null
    const { notes, coins } = pieceCounts(w, cur)
    const held = cur.denominations.filter((d) => (w.counts[String(d.value)] ?? 0) > 0)
    return (
      <li key={cur.code} class="wl-card" data-tour={first ? 'wallet-card' : undefined}>
        <div class="wl-card-head">
          <div>
            <span class="wl-code">{cur.code}</span>
            <span class="wl-name">{cur.name}</span>
          </div>
          <div class="wl-card-actions">
          <button
            type="button"
            class="btn"
            aria-label={`Top up ${cur.code} wallet`}
            onClick={() => setTopping(cur.code)}
          >
            Top up
          </button>
          <button
            type="button"
            class="btn"
            aria-label={`Edit ${cur.code} wallet`}
            onClick={() => setEditing(cur.code)}
          >
            Edit
          </button>
          </div>
        </div>
        <div class="wl-total">
          <strong>{money(sum, cur.code)}</strong>
          {conv !== null && <span class="muted">≈ {money(conv, home)}</span>}
        </div>
        {held.length > 0 ? (
          <div class="wl-chips">
            {held.map((d, i) => (
              <Chip key={d.value} denom={d} count={w.counts[String(d.value)]} index={i} />
            ))}
          </div>
        ) : (
          <p class="muted wl-none">Nothing counted yet</p>
        )}
        <p class="muted wl-pieces">
          {notes} {notes === 1 ? 'note' : 'notes'}, {coins} {coins === 1 ? 'coin' : 'coins'}
          {w.updatedOn ? ` - counted ${w.updatedOn}` : ''}
        </p>
        {isLow(w, cur, threshold) && <p class="wl-low">Running low - under {money(threshold, cur.code)}</p>}
      </li>
    )
  }

  const addBtn = (
    <button type="button" class="btn wl-add" data-tour="wallet-add" onClick={() => setAdding(true)}>
      + Add currency
    </button>
  )

  return (
    <>
      {!tipGone && codes.length > 0 && (
        <div class="wl-tip">
          <p>Your cash is shared across trips - leftovers carry over automatically.</p>
          <button
            type="button"
            class="btn btn-ghost"
            aria-label="Dismiss tip"
            onClick={() => {
              writeJSON(TIP, true)
              setTipGone(true)
            }}
          >
            Got it
          </button>
        </div>
      )}
      {codes.length === 0 ? (
        <div class="wl-card wl-empty">
          <h2>Track the cash in your pocket</h2>
          <p class="muted">Count your notes and coins once and PocketChange only suggests what you can actually hand over.</p>
          {addBtn}
        </div>
      ) : (
        <>
          <ul class="wl-cards">{codes.map((c, i) => card(byCode(c)!, i === 0))}</ul>
          {addBtn}
        </>
      )}

      {adding && (
        <Sheet id="wallet-add" title="Add currency" onClose={() => setAdding(false)}>
          <ul class="list">
            {ALL_CURRENCIES.filter((c) => !wallets[c.code]).map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  class="list-item"
                  onClick={() => {
                    setAdding(false)
                    setEditing(c.code)
                  }}
                >
                  <span class="list-code">{c.code}</span>
                  <span class="list-name">{c.name}</span>
                  <span class="list-symbol">{c.symbol}</span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}

      {topCur && wallets[topCur.code] && (
        <TopUpSheet
          currency={topCur}
          home={homeCur}
          rate={rateOf(topCur.code)}
          wallet={wallets[topCur.code]}
          today={today}
          onSave={(w) => {
            setWallet(topCur.code, w)
            setTopping(null)
          }}
          onClose={() => setTopping(null)}
        />
      )}

      {editCur && (
        <EditWalletSheet
          currency={editCur}
          home={homeCur}
          rate={rateOf(editCur.code)}
          wallet={wallets[editCur.code] ?? null}
          lowCash={lowCash[editCur.code] ?? 0}
          defaultLow={defaultLowThreshold(editCur)}
          today={today}
          onSave={(w, low) => {
            setWallet(editCur.code, w)
            setLowCash(editCur.code, low)
            setEditing(null)
          }}
          onStop={() => {
            setWallet(editCur.code, null)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

function HistoryView() {
  const { home, history, trips, activeTrip } = useAppState()
  const [filter, setFilter] = useState<TripFilter>(() =>
    activeTrip ? { kind: 'trip', id: activeTrip } : { kind: 'all' },
  )
  const [picking, setPicking] = useState(false)
  const homeCur = byCode(home) ?? ALL_CURRENCIES[0]

  const f: TripFilter = filter.kind === 'trip' && !trips.some((t) => t.id === filter.id) ? { kind: 'all' } : filter
  const label =
    f.kind === 'all' ? 'All trips' : f.kind === 'none' ? 'No trip' : (trips.find((t) => t.id === f.id)?.name ?? 'All trips')
  const items = filterHistory(history, f)
  const totals = tripTotals(history, f, (code) => byCode(code)?.minorUnits ?? 2, {
    code: home,
    minorUnits: homeCur.minorUnits,
  })

  const pick = (next: TripFilter) => {
    setFilter(next)
    setPicking(false)
  }
  const isOn = (k: TripFilter) => k.kind === f.kind && (k.kind !== 'trip' || (f.kind === 'trip' && k.id === f.id))

  return (
    <>
      <button
        type="button"
        class="btn wl-filter"
        data-tour="history-filter"
        aria-haspopup="dialog"
        aria-label={`Trip filter: ${label}. Change`}
        onClick={() => setPicking(true)}
      >
        {label} <ChevronDown />
      </button>

      <div class="wl-card wl-summary">
        <strong>
          {items.length} {items.length === 1 ? 'payment' : 'payments'}
        </strong>
        {totals.map((t) => (
          <div key={t.currency} class="wl-total">
            <span>{money(t.spent, t.currency)}</span>
            {t.homeEq !== null && t.currency !== home && <span class="muted">≈ {money(t.homeEq, home)}</span>}
          </div>
        ))}
      </div>

      <div data-tour="history-list">
        {items.length === 0 ? (
          <div class="wl-card wl-empty">
            <h2>No payments yet</h2>
            <p class="muted">
              {f.kind === 'all'
                ? 'Payments you confirm with Paid on the Pay tab show up here.'
                : 'Nothing recorded for this filter. Try All trips.'}
            </p>
          </div>
        ) : (
          <PaymentList items={items} showTrip={f.kind === 'all'} />
        )}
      </div>

      {picking && (
        <Sheet id="history-filter" title="Show payments for" onClose={() => setPicking(false)}>
          <ul class="list">
            {([{ kind: 'all' }, { kind: 'none' }] as TripFilter[]).map((k) => (
              <li key={k.kind}>
                <button type="button" class="list-item" aria-current={isOn(k) ? 'true' : undefined} onClick={() => pick(k)}>
                  <span class="list-name">{k.kind === 'all' ? 'All trips' : 'No trip'}</span>
                </button>
              </li>
            ))}
            {trips.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  class="list-item"
                  aria-current={isOn({ kind: 'trip', id: t.id }) ? 'true' : undefined}
                  onClick={() => pick({ kind: 'trip', id: t.id })}
                >
                  <span class="list-name">{t.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  )
}
