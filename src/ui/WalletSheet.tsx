import { money } from '../lib/money.ts'
import { useState } from 'preact/hooks'
import type { Currency } from '../data/schema.ts'

import type { Wallet } from '../engine/types.ts'
import { toHome } from '../rates/rates.ts'
import { pieceCounts, setCount, total } from '../wallet/wallet.ts'
import { CountRows } from './Stepper.tsx'
import { Sheet } from './Sheet.tsx'

interface Props {
  currency: Currency
  home: Currency
  rate: number // NaN when none
  wallet: Wallet | null
  today: string
  onSave: (w: Wallet) => void
  onStop: () => void
  onSetup: () => void
  onClose: () => void
}

const sameCounts = (a: Record<string, number>, b: Record<string, number>) => {
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k])
}

export function WalletSheet({ currency, home, rate, wallet, today, onSave, onStop, onSetup, onClose }: Props) {
  const [draft, setDraft] = useState<Wallet | null>(wallet)
  const [confirming, setConfirming] = useState(false)

  if (!wallet || !draft) {
    return (
      <Sheet id="wallet" title="Wallet" onClose={onClose}>
        <p>Not tracking {currency.code} cash</p>
        <p class="muted">Track the notes and coins you carry and the app will only suggest what you can actually hand over.</p>
        <button type="button" class="btn btn-primary" onClick={onSetup}>
          Set up wallet
        </button>
      </Sheet>
    )
  }

  const dirty = !sameCounts(draft.counts, wallet.counts)
  const sum = total(draft, currency)
  const { notes, coins } = pieceCounts(draft, currency)
  const conv = Number.isFinite(rate) ? toHome(sum, currency.minorUnits, rate, home.minorUnits) : null

  return (
    <Sheet id="wallet" title="Wallet" onClose={onClose}>
      <div class="wallet-total">
        <strong class="wallet-sum">{money(sum, currency.code)}</strong>
        {conv !== null && currency.code !== home.code && <span class="muted">≈ {money(conv, home.code)}</span>}
      </div>
      <div class="badges">
        <span class="badge">{notes} {notes === 1 ? 'note' : 'notes'}</span>
        <span class="badge">{coins} {coins === 1 ? 'coin' : 'coins'}</span>
        {wallet.updatedOn && <span class="muted">Counted {wallet.updatedOn}</span>}
      </div>

      <CountRows currency={currency} counts={draft.counts} onChange={(v, c) => setDraft(setCount(draft, v, c))} />

      <div class="row">
        <button type="button" class="btn btn-primary" disabled={!dirty} onClick={() => onSave({ ...draft, updatedOn: today })}>
          Save
        </button>
        <button type="button" class="btn" disabled={!dirty} onClick={() => setDraft(wallet)}>
          Discard
        </button>
      </div>

      {confirming ? (
        <div class="confirm">
          <p>Stop tracking {currency.code} cash? Your counts will be deleted from this device.</p>
          <div class="row">
            <button type="button" class="btn btn-danger" onClick={onStop}>
              Yes, stop tracking
            </button>
            <button type="button" class="btn" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <button type="button" class="btn btn-ghost" onClick={() => setConfirming(true)}>
          Stop tracking
        </button>
      )}
    </Sheet>
  )
}
