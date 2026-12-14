import { useEffect, useRef, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import type { ComboItem } from '../../engine/types.ts'
import { money } from '../../lib/money.ts'
import type { Payment } from '../../model/types.ts'
import { groupByDay } from '../../history/history.ts'
import { useAppState } from '../../state/AppState.tsx'
import { Chip, denomFor } from '../Chip.tsx'
import { prefersReducedMotion } from '../motion.ts'
import { dayLabel, timeLabel } from './walletView.ts'
import './wallet.css'

interface Props {
  items: Payment[]
  showTrip: boolean
}

const COLLAPSE_MS = 220

function ChipRow({ label, code, items }: { label: string; code: string; items: ComboItem[] }) {
  const cur = ALL_CURRENCIES.find((c) => c.code === code)
  if (!cur || items.length === 0) return null
  return (
    <div class="wl-pay-chips">
      <span class="wl-tag">{label}</span>
      {items.map((it, i) => {
        const d = denomFor(cur, it.value)
        return d ? <Chip key={it.value} denom={d} count={it.count} index={i} /> : null
      })}
    </div>
  )
}

/** History rows grouped by day, with inline undo. Shared by Wallet > History and the trip detail. */
export function PaymentList({ items, showTrip }: Props) {
  const { trips, undoPaid, toast } = useAppState()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const doUndo = (id: string) => {
    setConfirmId(null)
    const run = () => {
      const r = undoPaid(id)
      setRemoving(null)
      if (r) toast(r.drift ? 'Payment removed - check your cash' : 'Payment removed, cash added back')
    }
    if (prefersReducedMotion()) {
      run()
      return
    }
    setRemoving(id)
    timer.current = window.setTimeout(run, COLLAPSE_MS)
  }

  const now = new Date()
  const tripName = (id: string | null) => (id === null ? 'No trip' : (trips.find((t) => t.id === id)?.name ?? 'No trip'))

  return (
    <div class="wl-pay-list">
      {groupByDay(items).map((g) => (
        <section key={g.day} class="wl-day">
          <h3 class="wl-day-h">{dayLabel(g.day, now)}</h3>
          <ul class="wl-pay-rows">
            {g.items.map((p) => (
              <li key={p.id} class={`wl-pay${removing === p.id ? ' wl-pay-out' : ''}`}>
                <div class="wl-pay-top">
                  <div class="wl-pay-main">
                    <span class="wl-pay-name">{p.note ?? 'Payment'}</span>
                    <span class="wl-pay-meta">
                      {timeLabel(p.at)}
                      {showTrip && ` - ${tripName(p.tripId)}`}
                    </span>
                  </div>
                  <div class="wl-pay-side">
                    <strong class="wl-pay-price">{money(p.price, p.currency)}</strong>
                    {p.override && <span class="wl-tag wl-tag-own">Own amount</span>}
                  </div>
                </div>
                <ChipRow label="Gave" code={p.currency} items={p.handOver} />
                <ChipRow label="Got back" code={p.currency} items={p.change} />
                {confirmId === p.id ? (
                  <div class="confirm">
                    <p>Undo this payment? The cash goes back in your wallet.</p>
                    <div class="row">
                      <button type="button" class="btn btn-danger" onClick={() => doUndo(p.id)}>
                        Undo
                      </button>
                      <button type="button" class="btn" onClick={() => setConfirmId(null)}>
                        Keep
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    class="btn btn-ghost wl-undo"
                    aria-label={`Undo payment of ${money(p.price, p.currency)} at ${timeLabel(p.at)}`}
                    onClick={() => setConfirmId(p.id)}
                  >
                    Undo
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
