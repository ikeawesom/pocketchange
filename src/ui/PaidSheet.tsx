import { money } from '../lib/money.ts'
import { useState } from 'preact/hooks'
import type { Currency } from '../data/schema.ts'

import type { ComboItem, PayOption, Wallet } from '../engine/types.ts'
import { pay, setCount, total } from '../wallet/wallet.ts'
import { Chip, denomFor } from './Chip.tsx'
import { CountRows } from './Stepper.tsx'
import { Sheet } from './Sheet.tsx'

interface Props {
  currency: Currency
  option: PayOption
  wallet: Wallet
  today: string
  onConfirm: (next: Wallet, drift: boolean) => void
  onClose: () => void
}

function toCounts(items: ComboItem[]): Wallet {
  const counts: Record<string, number> = {}
  for (const it of items) counts[String(it.value)] = (counts[String(it.value)] ?? 0) + it.count
  return { v: 1, counts }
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

export function PaidSheet({ currency, option, wallet, today, onConfirm, onClose }: Props) {
  const [modify, setModify] = useState(false)
  const [change, setChange] = useState<Wallet>(() => toCounts(option.change))

  const changeItems = modify ? toItems(change, currency) : option.change
  const result = pay(wallet, option.handOver, changeItems, today)
  const left = total(result.wallet, currency)

  return (
    <Sheet id="paid" title={`Paid ${money(option.pay, currency.code)}`} onClose={onClose}>
      <section>
        <h3 class="guide-h">Handed over - {money(option.pay, currency.code)}</h3>
        <Chips items={option.handOver} currency={currency} />
      </section>
      <section>
        <h3 class="guide-h">Change received</h3>
        {changeItems.length === 0 ? <p>Nothing - exact</p> : <Chips items={changeItems} currency={currency} />}
      </section>

      {modify ? (
        <CountRows currency={currency} counts={change.counts} onChange={(v, c) => setChange(setCount(change, v, c))} />
      ) : (
        <button type="button" class="btn" onClick={() => setModify(true)}>
          Modify change
        </button>
      )}

      <p class="muted" aria-live="polite">You will have {money(left, currency.code)} left</p>
      <div class="row">
        <button type="button" class="btn btn-primary" onClick={() => onConfirm(result.wallet, result.drift)}>
          Confirm
        </button>
        <button type="button" class="btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Sheet>
  )
}
