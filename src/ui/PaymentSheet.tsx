// View, edit (note, category, date) or remove one payment. Amount is never editable.
import { useRef, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../data/index.ts'
import type { ComboItem } from '../engine/types.ts'
import { money } from '../lib/money.ts'
import { CATEGORIES, CATEGORY_LABEL, NOTE_MAX } from '../model/types.ts'
import type { Category, Payment } from '../model/types.ts'
import { useAppState } from '../state/AppState.tsx'
import { Chip, denomFor } from './Chip.tsx'
import { Sheet, useSheetClose } from './Sheet.tsx'
import { dayOf } from './trips/tripView.ts'
import './payments.css'

function ChipRow({ label, code, items }: { label: string; code: string; items: ComboItem[] }) {
  const cur = ALL_CURRENCIES.find((c) => c.code === code)
  if (!cur || items.length === 0) return null
  return (
    <div class="pay-chips">
      <span class="caps pay-chips-label">{label}</span>
      {items.map((it, i) => {
        const d = denomFor(cur, it.value)
        return d ? <Chip key={it.value} denom={d} count={it.count} index={i} /> : null
      })}
    </div>
  )
}

/** Hands the Sheet's animated close out to the parent, which renders the Sheet and cannot read its context. */
function CloseBridge({ to }: { to: { current: (after?: () => void) => void } }) {
  to.current = useSheetClose()
  return null
}

interface Props {
  payment: Payment
  tripName: string
  onClose: () => void
}

export function PaymentSheet({ payment: p, tripName, onClose }: Props) {
  const { editPayment, undoPaid, toast } = useAppState()
  const [note, setNote] = useState(p.note ?? '')
  const [category, setCategory] = useState<Category | null>(p.category ?? null)
  const [day, setDay] = useState(dayOf(p.at))
  const [confirming, setConfirming] = useState(false)
  const sheetClose = useRef<(after?: () => void) => void>((after) => after?.())

  const save = () => {
    editPayment(p.id, { note, category, ...(day ? { day } : {}) })
    sheetClose.current(onClose)
  }
  const remove = () => {
    const r = undoPaid(p.id)
    sheetClose.current(onClose)
    if (r) toast(r.drift ? 'Payment removed - check your cash' : 'Payment removed - cash returned')
  }

  const footer = confirming ? (
    <div class="pay-confirm" role="alertdialog" aria-label="Confirm remove">
      <p>Remove this payment? The cash goes back in your wallet.</p>
      <div class="actions">
        <button type="button" class="btn" onClick={() => setConfirming(false)}>
          Keep
        </button>
        <button type="button" class="btn btn-danger" onClick={remove}>
          Remove payment
        </button>
      </div>
    </div>
  ) : (
    <>
      <div class="actions">
        <button type="button" class="btn" onClick={() => sheetClose.current(onClose)}>
          Cancel
        </button>
        <button type="button" class="btn btn-primary" onClick={save}>
          Save
        </button>
      </div>
      <button type="button" class="btn btn-danger btn-block" onClick={() => setConfirming(true)}>
        Remove payment
      </button>
    </>
  )

  return (
    <Sheet id="payment-sheet" title="Payment" onClose={onClose} footer={footer}>
      <div class="pay-sheet">
        <CloseBridge to={sheetClose} />
        <dl class="pay-facts">
          <dt>Amount</dt>
          <dd class="pay-ic">{money(p.price, p.currency)}</dd>
          <dt>Trip</dt>
          <dd>{tripName}</dd>
          {p.rate && (
            <>
              <dt>Rate</dt>
              <dd class="pay-ic">
                1 {p.rate.home} = {Number(p.rate.perHome.toPrecision(5))} {p.currency}
              </dd>
            </>
          )}
        </dl>
        <ChipRow label="Gave" code={p.currency} items={p.handOver} />
        <ChipRow label="Got back" code={p.currency} items={p.change} />
        <p class="fineprint">Wrong amount? Remove it and record it again.</p>
        <label class="field">
          <span class="field-label">Note</span>
          <input class="input" type="text" value={note} maxLength={NOTE_MAX} onInput={(e) => setNote((e.target as HTMLInputElement).value)} />
        </label>
        <div class="field" role="group" aria-label="Category">
          <span class="field-label">Category</span>
          <div class="pay-cats">
            <button type="button" class="pay-cat" aria-pressed={category === null} onClick={() => setCategory(null)}>
              None
            </button>
            {CATEGORIES.map((c) => (
              <button key={c} type="button" class="pay-cat" aria-pressed={category === c} onClick={() => setCategory(c)}>
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        </div>
        <label class="field">
          <span class="field-label">Date</span>
          <input class="input" type="date" value={day} onInput={(e) => setDay((e.target as HTMLInputElement).value)} />
        </label>
      </div>
    </Sheet>
  )
}
