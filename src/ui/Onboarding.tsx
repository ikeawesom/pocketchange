import { money } from '../lib/money.ts'
import { useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../data/index.ts'

import type { Wallet } from '../engine/types.ts'
import { setCount, total, proposeOpening } from '../wallet/wallet.ts'
import { CountRows } from './Stepper.tsx'
import { Sheet } from './Sheet.tsx'

interface Props {
  initialCode: string
  startStep: 1 | 2
  home: string
  /** Foreign MAJOR per 1 home MAJOR for a code, or NaN when unknown. */
  rateOf: (code: string) => number
  today: string
  onDone: (code: string, wallet: Wallet) => void
  onSkip: () => void
}

export function Onboarding({ initialCode, startStep, home, rateOf, today, onDone, onSkip }: Props) {
  const [step, setStep] = useState<1 | 2>(startStep)
  const [code, setCode] = useState(initialCode)
  const [amount, setAmount] = useState('')
  const [draft, setDraft] = useState<Wallet>({ v: 1, counts: {}, updatedOn: today })

  const currency = ALL_CURRENCIES.find((c) => c.code === code) ?? ALL_CURRENCIES[0]
  const rate = rateOf(code)
  const amountNum = /^(\d+\.?\d*|\.\d+)$/.test(amount.trim()) ? Number(amount.trim()) : null
  const amountBad = amount.trim() !== '' && (amountNum === null || amountNum <= 0)
  const canPropose = amountNum !== null && amountNum > 0 && Number.isFinite(rate) && code !== home

  const next = () => {
    setDraft(canPropose ? proposeOpening(amountNum, rate, currency, today) : { v: 1, counts: {}, updatedOn: today })
    setStep(2)
  }

  return (
    <Sheet id="onboarding" title={step === 1 ? 'Track the cash you carry?' : `Your ${code} cash`} full onClose={onSkip}>
      {step === 1 ? (
        <>
          <p class="muted">Tell the app which notes and coins you have, and it will only suggest what you can hand over. You can change this any time.</p>
          <label class="field">
            <span class="field-label">Currency</span>
            <select class="select" value={code} onChange={(e) => setCode((e.currentTarget as HTMLSelectElement).value)}>
              {ALL_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
          </label>
          <label class="field">
            <span class="field-label">{home} you exchanged (optional)</span>
            <input
              class="search"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 300"
              value={amount}
              aria-invalid={amountBad}
              onInput={(e) => setAmount((e.currentTarget as HTMLInputElement).value)}
            />
          </label>
          {amountNum !== null && !canPropose && (
            <p class="muted">No {home} to {code} rate yet, so you will enter the counts yourself.</p>
          )}
          <div class="row">
            <button type="button" class="btn btn-primary" disabled={amountBad} onClick={next}>
              Next
            </button>
            <button type="button" class="btn" onClick={onSkip}>
              Not now
            </button>
          </div>
        </>
      ) : (
        <>
          <div class="wallet-total">
            <strong class="wallet-sum">{money(total(draft, currency), code)}</strong>
            <span class="muted">{canPropose ? 'Proposed mix - adjust to match your cash' : 'Enter what you have'}</span>
          </div>
          <CountRows currency={currency} counts={draft.counts} onChange={(v, c) => setDraft(setCount(draft, v, c))} />
          <div class="row">
            {startStep === 1 && (
              <button type="button" class="btn" onClick={() => setStep(1)}>
                Back
              </button>
            )}
            <button type="button" class="btn btn-primary" onClick={() => onDone(code, { ...draft, updatedOn: today })}>
              Done
            </button>
            <button type="button" class="btn btn-ghost" onClick={onSkip}>
              Not now
            </button>
          </div>
        </>
      )}
    </Sheet>
  )
}
