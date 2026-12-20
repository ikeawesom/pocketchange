import { useState } from 'preact/hooks'
import type { Currency } from '../../data/schema.ts'
import type { Wallet } from '../../engine/types.ts'
import { money } from '../../lib/money.ts'
import { addToWallet, emptyWallet, parseExchanged, proposeOpening, setCount, total } from '../../wallet/wallet.ts'
import { useAppState } from '../../state/AppState.tsx'
import { Sheet, useSheetClose } from '../Sheet.tsx'
import { CountRows } from '../Stepper.tsx'
import './wallet.css'

interface Props {
  currency: Currency
  home: Currency
  /** NaN when no rate. */
  rate: number
  wallet: Wallet
  today: string
  onSave: (w: Wallet) => void
  onClose: () => void
}

function TopUpFooter({ canSave, onSave }: { canSave: boolean; onSave: () => void }) {
  const close = useSheetClose()
  return (
    <div class="actions">
      <button type="button" class="btn" onClick={() => close()}>
        Cancel
      </button>
      <button type="button" class="btn btn-primary" disabled={!canSave} onClick={() => close(onSave)}>
        Save
      </button>
    </div>
  )
}

/** Add freshly exchanged notes onto a held wallet: only the new notes are shown and adjusted. */
export function TopUpSheet({ currency, home, rate, wallet, today, onSave, onClose }: Props) {
  const { toast } = useAppState()
  const [amount, setAmount] = useState('')
  const [extra, setExtra] = useState<Wallet>(() => emptyWallet(today))
  const canExchange = currency.code !== home.code && Number.isFinite(rate)
  const added = total(extra, currency)
  const merged = addToWallet(wallet, extra, today)

  const footer = <TopUpFooter canSave={added > 0} onSave={() => {
    onSave(merged)
    toast('Cash added')
  }} />

  return (
    <Sheet id="wallet-topup" title={`Top up ${currency.code}`} onClose={onClose} footer={footer}>
      <div class="wallet-total">
        <strong class="wallet-sum">{money(total(merged, currency), currency.code)}</strong>
        <span class="muted">
          New total{added > 0 ? ` (+${money(added, currency.code)})` : ''}
        </span>
      </div>

      {canExchange && (
        <label class="field">
          <span class="field-label">{home.code} you exchanged</span>
          <input
            class="input num"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="e.g. 300"
            value={amount}
            onInput={(e) => {
              const v = (e.currentTarget as HTMLInputElement).value
              setAmount(v)
              const n = parseExchanged(v)
              if (n !== null) setExtra(proposeOpening(n, rate, currency, today))
            }}
          />
        </label>
      )}
      {!canExchange && currency.code !== home.code && <p class="muted">No rate yet - enter the new notes yourself.</p>}

      <CountRows currency={currency} counts={extra.counts} onChange={(v, c) => setExtra(setCount(extra, v, c))} />
    </Sheet>
  )
}
