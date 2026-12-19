import { navigate } from '../lib/router.ts'
import { money } from '../lib/money.ts'
import type { Currency } from '../data/schema.ts'
import type { Pick } from '../engine/custom.ts'
import type { Wallet } from '../engine/types.ts'
import { Chip } from './Chip.tsx'
import { Stepper } from './Stepper.tsx'

interface Props {
  currency: Currency
  wallet: Wallet | null
  pick: Pick
  /** Amount due in minor units (after cash rounding). */
  due: number
  total: number
  onChange: (value: number, count: number) => void
}

/** "My own": -/+ steppers for the denominations the wallet holds, capped at the held count. */
const goWallet = (e: Event) => {
  e.preventDefault()
  navigate('#/wallet/holding')
}

export function CustomPicker({ currency, wallet, pick, due, total, onChange }: Props) {
  if (!wallet) {
    return (
      <p class="custom-hint">
        My own needs your cash. <a href="#/wallet/holding" onClick={goWallet}>Add what you carry in Wallet</a> to pick notes and coins.
      </p>
    )
  }
  const held = currency.denominations
    .map((d) => ({ d, n: wallet.counts[String(d.value)] ?? 0 }))
    .filter((x) => Number.isInteger(x.n) && x.n > 0)
  if (held.length === 0) {
    return (
      <p class="custom-hint">
        Your {currency.code} wallet is empty. <a href="#/wallet/holding" onClick={goWallet}>Add cash in Wallet</a> to pick notes and coins.
      </p>
    )
  }

  let status = 'Pick what you will hand over'
  let tone = 'idle'
  if (total > 0) {
    if (total < due) {
      status = `Short by ${money(due - total, currency.code)}`
      tone = 'short'
    } else if (total === due) {
      status = 'Exact - no change'
      tone = 'ok'
    } else {
      status = `Change ${money(total - due, currency.code)}`
      tone = 'ok'
    }
  }

  return (
    <section class="custom" aria-label="My own hand-over">
      <p class={`custom-status custom-${tone}`} role="status" aria-live="polite">
        {status}
      </p>
      <ul class="count-rows">
        {held.map(({ d, n }) => (
          <li key={d.value} class="count-row">
            <Chip denom={d} />
            <span class="custom-have">Have {n}</span>
            <Stepper
              label={`${d.label} ${d.type}`}
              value={pick[String(d.value)] ?? 0}
              max={n}
              onChange={(c) => onChange(d.value, c)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
