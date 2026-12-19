import { useState } from 'preact/hooks'
import { money } from '../../lib/money.ts'
import type { Category, Payment } from '../../model/types.ts'
import { CATEGORY_LABEL } from '../../model/types.ts'
import { groupByDay } from '../../history/history.ts'
import { useAppState } from '../../state/AppState.tsx'
import { ChevronRight, Food, Other, Receipt, Shopping, Stay, Transport } from '../Icons.tsx'
import { PaymentSheet } from '../PaymentSheet.tsx'
import { dayLabel, timeLabel } from './walletView.ts'
import '../payments.css'

interface Props {
  items: Payment[]
  showTrip: boolean
  /** Render nothing when empty (the caller shows its own empty state). */
  hideEmpty?: boolean
}

const ICON: Record<Category, () => preact.JSX.Element> = {
  food: Food,
  transport: Transport,
  shopping: Shopping,
  stay: Stay,
  other: Other,
}

/** Payments as a day-grouped timeline; a row opens the payment sheet. Shared by Wallet > History and the trip detail. */
export function PaymentList({ items, showTrip, hideEmpty }: Props) {
  const { trips } = useAppState()
  const [openId, setOpenId] = useState<string | null>(null)

  if (items.length === 0) return hideEmpty ? null : <p class="pay-empty">No payments yet</p>

  const now = new Date()
  const tripName = (id: string | null) => (id === null ? 'No trip' : (trips.find((t) => t.id === id)?.name ?? 'No trip'))
  const open = items.find((p) => p.id === openId)

  return (
    <div class="pay-list">
      {groupByDay(items).map((g) => (
        <section key={g.day}>
          <h3 class="tl-day">{dayLabel(g.day, now)}</h3>
          {g.items.map((p, i) => {
            const Icon = p.category ? ICON[p.category] : Receipt
            const title = p.note ?? (p.category ? CATEGORY_LABEL[p.category] : 'Payment')
            const sub = [p.currency, p.changeTotal > 0 ? `change ${money(p.changeTotal, p.currency)}` : 'exact', showTrip ? tripName(p.tripId) : '']
              .filter(Boolean)
              .join(' · ')
            return (
              <button
                key={p.id}
                type="button"
                class={`tl-row${i < g.items.length - 1 ? ' tl-join' : ''}`}
                aria-label={`${title}, ${money(p.price, p.currency)}, ${timeLabel(p.at)}. Open details`}
                onClick={() => setOpenId(p.id)}
              >
                <span class="tl-rail">
                  <span class="tl-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span class="tl-time pay-ic">{timeLabel(p.at)}</span>
                </span>
                <span class="tl-main">
                  <span class="tl-title">{title}</span>
                  <span class="tl-sub">{sub}</span>
                </span>
                <span class="tl-amt pay-ic">{money(p.price, p.currency)}</span>
                <span class="tl-chev" aria-hidden="true">
                  <ChevronRight />
                </span>
              </button>
            )
          })}
        </section>
      ))}
      {open && <PaymentSheet payment={open} tripName={tripName(open.tripId)} onClose={() => setOpenId(null)} />}
    </div>
  )
}
