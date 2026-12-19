import { useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import type { Currency } from '../../data/schema.ts'
import { filterHistory } from '../../history/history.ts'
import { money } from '../../lib/money.ts'
import { isString, readJSON } from '../../lib/storage.ts'
import type { TripFilter } from '../../model/types.ts'
import { rateFor, toHome } from '../../rates/rates.ts'
import { navigate } from '../../lib/router.ts'
import { useAppRates, useAppState } from '../../state/AppState.tsx'
import { tripTotals } from '../../trips/trips.ts'
import { defaultLowThreshold, isLow, isoDay, pieceCounts, total } from '../../wallet/wallet.ts'
import { EmptyState } from '../EmptyState.tsx'
import { Chip } from '../Chip.tsx'
import { AppBar } from '../AppBar.tsx'
import { Screen } from '../Screen.tsx'
import { ChevronDown, EmptyWalletIcon, Pencil, TopUp } from '../Icons.tsx'
import { Sheet } from '../Sheet.tsx'
import { EditWalletSheet } from './EditWalletSheet.tsx'
import { TopUpSheet } from './TopUpSheet.tsx'
import { PaymentList } from './PaymentList.tsx'
import { shortDay, sortWalletCodes } from './walletView.ts'
import './wallet.css'

interface Props {
  segment: 'holding' | 'history'
}

const byCode = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)

export function WalletScreen({ segment }: Props) {
  return (
    <Screen class="wl-screen" bar={<AppBar title="Wallet" />}>
      <div
        class="seg"
        role="tablist"
        aria-label="Wallet view"
        data-tour="wallet-segments"
        onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
          e.preventDefault()
          const next = segment === 'holding' ? 'history' : 'holding'
          navigate('#/wallet/' + next)
          ;(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=tab]')[next === 'holding' ? 0 : 1]?.focus()
        }}
      >
        <span
          class="seg-pill"
          aria-hidden="true"
          style={{
            left: 'var(--s1)',
            width: 'calc((100% - var(--s1) * 3) / 2)',
            transform: `translateX(${segment === 'holding' ? '0' : 'calc(100% + var(--s1))'})`,
          }}
        />
        {(['holding', 'history'] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={segment === s}
            tabIndex={segment === s ? 0 : -1}
            onClick={() => navigate('#/wallet/' + s)}
          >
            {s === 'holding' ? 'Holding' : 'History'}
          </button>
        ))}
      </div>
      {segment === 'holding' ? <Holding /> : <HistoryView />}
    </Screen>
  )
}

function Holding() {
  const { home, wallets, setWallet, lowCash, setLowCash } = useAppState()
  const { cache, overrides } = useAppRates()
  const [editing, setEditing] = useState<string | null>(null)
  const [topping, setTopping] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const payCode = readJSON('currency', isString, '')
  const homeCur = byCode(home) ?? ALL_CURRENCIES[0]
  const codes = sortWalletCodes(wallets, payCode).filter((c) => byCode(c))
  const now = new Date()
  const today = isoDay(now)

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
              class="icon-btn"
              aria-label={`Top up ${cur.code}`}
              onClick={() => setTopping(cur.code)}
            >
              <TopUp />
            </button>
            <button
              type="button"
              class="icon-btn"
              aria-label={`Edit ${cur.code}`}
              onClick={() => setEditing(cur.code)}
            >
              <Pencil />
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
          {w.updatedOn ? ` - counted ${shortDay(w.updatedOn, now)}` : ''}
        </p>
        {isLow(w, cur, threshold) && <p class="wl-low">Running low - under {money(threshold, cur.code)}</p>}
      </li>
    )
  }

  const addBtn = (
    <button type="button" class="btn btn-primary" data-tour="wallet-add" onClick={() => setAdding(true)}>
      + Add currency
    </button>
  )

  return (
    <>
      {codes.length > 0 && (
        <p class="fineprint">Your cash is shared across trips - leftovers carry over automatically.</p>
      )}
      {codes.length === 0 ? (
        <EmptyState
          icon={<EmptyWalletIcon />}
          title="No cash tracked yet"
          text="Count the notes and coins in your pocket and PocketChange only suggests what you can hand over."
          action={addBtn}
        />
      ) : (
        <>
          <ul class="wl-cards">{codes.map((c, i) => card(byCode(c)!, i === 0))}</ul>
          <div class="actions">{addBtn}</div>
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

      {items.length > 0 && (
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
      )}

      <div class="wl-history" data-tour="history-list">
        {items.length === 0 ? (
          <EmptyState
            icon={<EmptyWalletIcon />}
            title="No payments yet"
            text={
              f.kind !== 'all' && history.length > 0
                ? 'Nothing recorded for this trip yet. Try All trips.'
                : 'Payments you mark as paid on the Pay tab show up here.'
            }
          />
        ) : (
          <PaymentList items={items} showTrip={f.kind === 'all'} hideEmpty />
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
