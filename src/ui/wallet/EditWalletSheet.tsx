import { useRef, useState } from 'preact/hooks'
import type { Currency } from '../../data/schema.ts'
import type { Wallet } from '../../engine/types.ts'
import { money } from '../../lib/money.ts'
import { toHome } from '../../rates/rates.ts'
import { parseExchanged, pieceCounts, parseMajor, proposeOpening, setCount, total } from '../../wallet/wallet.ts'
import { useAppState } from '../../state/AppState.tsx'
import { ConfirmDialog } from '../ConfirmDialog.tsx'
import { FieldError } from '../FieldError.tsx'
import { Sheet, useSheetClose } from '../Sheet.tsx'
import { CountRows } from '../Stepper.tsx'
import { minorToMajor } from './walletView.ts'
import './wallet.css'

interface Props {
  currency: Currency
  home: Currency
  /** NaN when no rate. */
  rate: number
  /** null = not tracked yet (Add currency). */
  wallet: Wallet | null
  /** Stored low-cash threshold in minor units; 0 = default. */
  lowCash: number
  defaultLow: number
  today: string
  onSave: (w: Wallet, lowCash: number) => void
  onStop: () => void
  onClose: () => void
}

interface FooterProps {
  code: string
  showStop: boolean
  canSave: boolean
  /** Receives the Sheet's animated close, for the confirm dialog that sits outside the Sheet. */
  closeRef: { current: (after?: () => void) => void }
  onAskStop: () => void
  onSave: () => void
}

/** Sheet footer; its own component so it can reach the Sheet's animated close. */
function EditFooter({ code, showStop, canSave, closeRef, onAskStop, onSave }: FooterProps) {
  const close = useSheetClose()
  closeRef.current = close
  return (
    <>
      <div class="actions">
        <button type="button" class="btn" onClick={() => close()}>
          Cancel
        </button>
        <button type="button" class="btn btn-primary" disabled={!canSave} onClick={() => close(onSave)}>
          Save
        </button>
      </div>
      {showStop && (
        <button type="button" class="btn btn-danger btn-block" onClick={onAskStop}>
          Stop tracking {code}
        </button>
      )}
    </>
  )
}

const sameCounts = (a: Record<string, number>, b: Record<string, number>) => {
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k])
}

export function EditWalletSheet({ currency, home, rate, wallet, lowCash, defaultLow, today, onSave, onStop, onClose }: Props) {
  const { toast } = useAppState()
  const base: Wallet = wallet ?? { v: 1, counts: {}, updatedOn: today }
  const [draft, setDraft] = useState<Wallet>(base)
  const [low, setLow] = useState(minorToMajor(lowCash, currency.minorUnits))
  const [amount, setAmount] = useState('')
  const [confirming, setConfirming] = useState(false)
  const closeRef = useRef<(after?: () => void) => void>(() => {})

  const trimmed = low.trim()
  const lowMinor = trimmed === '' ? 0 : parseMajor(trimmed, currency.minorUnits)
  const lowBad = lowMinor === null
  const dirty = !wallet || !sameCounts(draft.counts, base.counts) || (lowMinor ?? -1) !== lowCash

  const sum = total(draft, currency)
  const { notes, coins } = pieceCounts(draft, currency)
  const conv = Number.isFinite(rate) ? toHome(sum, currency.minorUnits, rate, home.minorUnits) : null

  const canExchange = !wallet && currency.code !== home.code && Number.isFinite(rate)

  const footer = (
    <EditFooter
      code={currency.code}
      showStop={!!wallet}
      canSave={dirty && !lowBad}
      closeRef={closeRef}
      onAskStop={() => setConfirming(true)}
      onSave={() => {
        onSave({ ...draft, updatedOn: today }, lowMinor ?? 0)
        toast('Wallet saved')
      }}
    />
  )

  return (
    <>
    <Sheet id="wallet-edit" title={`${currency.code} wallet`} onClose={onClose} footer={footer}>
      <div class="wallet-total">
        <strong class="wallet-sum">{money(sum, currency.code)}</strong>
        {conv !== null && currency.code !== home.code && <span class="muted">≈ {money(conv, home.code)}</span>}
      </div>
      <div class="badges">
        <span class="badge">{notes} {notes === 1 ? 'note' : 'notes'}</span>
        <span class="badge">{coins} {coins === 1 ? 'coin' : 'coins'}</span>
      </div>

      {canExchange && (
        <label class="field">
          <span class="field-label">{home.code} you exchanged (optional)</span>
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
              if (n !== null) setDraft(proposeOpening(n, rate, currency, today))
            }}
          />
        </label>
      )}

      <CountRows currency={currency} counts={draft.counts} onChange={(v, c) => setDraft(setCount(draft, v, c))} />

      <div class="field">
        <label class="field-label" for="wl-low">Low-cash warning below</label>
        <input
          id="wl-low"
          class="input num"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder={`${minorToMajor(defaultLow, currency.minorUnits)} (largest note)`}
          value={low}
          aria-invalid={lowBad ? 'true' : undefined}
          onInput={(e) => setLow((e.currentTarget as HTMLInputElement).value)}
        />
        {lowBad && <FieldError>Enter an amount in {currency.code}, up to {currency.minorUnits} decimals.</FieldError>}
      </div>
    </Sheet>
    {confirming && (
      <ConfirmDialog
        id="wallet-stop"
        title={`Stop tracking ${currency.code} cash?`}
        body="Your counts will be deleted from this device."
        confirmLabel="Stop tracking"
        cancelLabel="Keep it"
        onConfirm={() => {
          setConfirming(false)
          closeRef.current(() => {
            onStop()
            toast(`Stopped tracking ${currency.code}`)
          })
        }}
        onCancel={() => setConfirming(false)}
      />
    )}
    </>
  )
}
