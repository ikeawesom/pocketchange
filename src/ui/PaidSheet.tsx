import type { JSX } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { Currency } from '../data/schema.ts'
import type { ComboItem, PayOption, Wallet } from '../engine/types.ts'
import { money } from '../lib/money.ts'
import { CATEGORIES, CATEGORY_LABEL, NOTE_MAX, type Category } from '../model/types.ts'
import { useAppState } from '../state/AppState.tsx'
import { itemsTotal, pay, setCount, total } from '../wallet/wallet.ts'
import { Chip, denomFor } from './Chip.tsx'
import { Confetti } from './Confetti.tsx'
import { Food, Other, Shopping, Stay, Transport } from './Icons.tsx'
import { CountRows } from './Stepper.tsx'
import { Sheet, useSheetClose } from './Sheet.tsx'
import './paid.css'

interface Props {
  currency: Currency
  option: PayOption
  /** Price due (after cash rounding), minor units. */
  price: number
  /** Tracked wallet for this currency; null = not tracking. */
  wallet: Wallet | null
  today: string
  /** Called once the payment is recorded and the sheet should go (clears the price). */
  onDone: () => void
  /** Closed without recording. */
  onClose: () => void
}

const STAMP_MS = 1600

const CATEGORY_ICON: Record<Category, () => JSX.Element> = {
  food: Food,
  transport: Transport,
  shopping: Shopping,
  stay: Stay,
  other: Other,
}

function toCounts(items: ComboItem[]): Wallet {
  const counts: Record<string, number> = {}
  for (const it of items) counts[String(it.value)] = (counts[String(it.value)] ?? 0) + it.count
  return { v: 1, counts }
}

function sameItems(a: ComboItem[], b: ComboItem[]): boolean {
  const key = (xs: ComboItem[]) =>
    Object.entries(toCounts(xs).counts).filter(([, n]) => n > 0).sort(([x], [y]) => Number(x) - Number(y)).join(';')
  return key(a) === key(b)
}

function toItems(w: Wallet, currency: Currency): ComboItem[] {
  return currency.denominations
    .map((d) => ({ value: d.value, count: w.counts[String(d.value)] ?? 0 }))
    .filter((i) => i.count > 0)
}

function Chips({ items, currency }: { items: ComboItem[]; currency: Currency }) {
  return (
    <div class="tray-chips">
      {items.map((it) => {
        const d = denomFor(currency, it.value)
        return d ? <Chip key={it.value} denom={d} count={it.count} /> : null
      })}
    </div>
  )
}

/** Hands the Sheet's animated close out to the parent, which renders the Sheet and cannot read its context. */
function CloseBridge({ to }: { to: { current: (after?: () => void) => void } }) {
  to.current = useSheetClose()
  return null
}

export function PaidSheet({ currency, option, price, wallet: liveWallet, today, onDone, onClose }: Props) {
  const app = useAppState()
  // Freeze the wallet as it was when the sheet opened: after Confirm the live wallet already holds
  // the new counts, and the effect line must not re-apply the payment during the stamp.
  const [wallet] = useState(liveWallet)
  const [modify, setModify] = useState(false)
  const [change, setChange] = useState<Wallet>(() => toCounts(option.change))
  const [note, setNote] = useState('')
  const [category, setCategory] = useState<Category | undefined>(undefined)
  const [recorded, setRecorded] = useState(false)
  const [drift, setDrift] = useState(false)
  const [stamp, setStamp] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const sheetClose = useRef<(after?: () => void) => void>((after) => after?.())
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const code = currency.code
  const changeItems = modify ? toItems(change, currency) : option.change
  const changeTotal = itemsTotal(changeItems)
  const tripName = app.trips.find((t) => t.id === app.activeTrip)?.name ?? null
  const after = wallet ? pay(wallet, option.handOver, changeItems, today) : null

  const confirm = () => {
    if (stamp) return
    if (recorded) {
      sheetClose.current(onDone)
      return
    }
    const r = app.recordPaid({
      currency: code,
      price,
      handOver: option.handOver,
      change: changeItems,
      // Own amount only when the change actually differs from the suggested option.
      override: modify && !sameItems(changeItems, option.change),
      note: note.trim() === '' ? undefined : note.trim(),
      category,
    })
    setRecorded(true)
    if (r.drift) {
      setDrift(true)
      return
    }
    setStamp(true)
    timer.current = window.setTimeout(finish, STAMP_MS)
  }
  // The timer or a tap on the stamp, whichever comes first.
  const finish = () => {
    window.clearTimeout(timer.current)
    sheetClose.current(onDone)
  }
  const close = () => (recorded ? onDone() : onClose())

  return (
    <Sheet
      id="paid"
      title={`Paid ${money(price, code)}?`}
      onClose={close}
      footer={
        <div class="actions">
          {!recorded && (
            <button type="button" class="btn" onClick={() => sheetClose.current(onClose)}>
              Cancel
            </button>
          )}
          <button type="button" class="btn btn-primary" onClick={confirm} disabled={stamp}>
            {recorded ? 'Done' : 'Confirm'}
          </button>
        </div>
      }
    >
      <CloseBridge to={sheetClose} />
      <section>
        <h3 class="guide-h">
          You handed over - <span class="paid-total">{money(option.pay, code)}</span>
        </h3>
        <Chips items={option.handOver} currency={currency} />
      </section>
      <section>
        <h3 class="guide-h">
          You got back{changeTotal > 0 && (
            <>
              {' - '}
              <span class="paid-total">{money(changeTotal, code)}</span>
            </>
          )}
        </h3>
        {changeItems.length === 0 ? <p>Nothing - exact</p> : <Chips items={changeItems} currency={currency} />}
      </section>

      {!recorded &&
        (modify ? (
          <CountRows currency={currency} counts={change.counts} onChange={(v, c) => setChange(setCount(change, v, c))} />
        ) : (
          <button type="button" class="btn" onClick={() => setModify(true)}>
            Modify change
          </button>
        ))}

      <div class="field">
        <span class="field-label" id="paid-cat-label">
          Category
        </span>
        <span class="fineprint">Nothing picked saves as Other.</span>
        <div class="paid-cats" role="group" aria-labelledby="paid-cat-label">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c]
            const on = category === c
            return (
              <button
                key={c}
                type="button"
                class="paid-cat"
                aria-pressed={on}
                disabled={recorded}
                onClick={() => setCategory(on ? undefined : c)}
              >
                <Icon />
                <span>{CATEGORY_LABEL[c]}</span>
              </button>
            )
          })}
        </div>
      </div>

      <label class="field">
        <span class="field-label">Note (optional)</span>
        <input
          class="input"
          type="text"
          maxLength={NOTE_MAX}
          autoComplete="off"
          value={note}
          disabled={recorded}
          onInput={(e) => setNote((e.currentTarget as HTMLInputElement).value.slice(0, NOTE_MAX))}
        />
        <span class="paid-note-count" aria-hidden="true">
          {note.length}/{NOTE_MAX}
        </span>
      </label>

      <p class="paid-meta" aria-live="polite">
        <span>Trip: {tripName ?? 'No trip'}</span>
        {wallet && after && (
          <span>
            {code} wallet {money(total(wallet, currency), code)} {'->'} {money(total(after.wallet, currency), code)}
          </span>
        )}
      </p>
      {drift && (
        <p class="paid-drift" role="status">
          Saved - check your cash, the wallet held less than you handed over.
        </p>
      )}

      {stamp && (
        <div class="paid-stamp-wrap" aria-hidden="true" onClick={finish}>
          <Confetti />
          <div class="paid-stamp">PAID</div>
        </div>
      )}
    </Sheet>
  )
}
