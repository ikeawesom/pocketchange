import { money } from '../lib/money.ts'
import type { Currency } from '../data/schema.ts'
import { Chip } from './Chip.tsx'


interface StepperProps {
  label: string
  value: number
  onChange: (n: number) => void
  /** Upper bound (default 9999), e.g. the count held in the wallet. */
  max?: number
}

const MAX = 9999

/** [-] digits input [+]. 44px targets. */
export function Stepper({ label, value, onChange, max = MAX }: StepperProps) {
  const set = (n: number) => onChange(Math.min(Math.min(MAX, max), Math.max(0, n)))
  return (
    <div class="stepper">
      <button type="button" class="step-btn" aria-label={`Fewer ${label}`} disabled={value <= 0} onClick={() => set(value - 1)}>
        -
      </button>
      <input
        class="step-input"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={`Count of ${label}`}
        value={String(value)}
        onInput={(e) => {
          const el = e.currentTarget as HTMLInputElement
          const digits = el.value.replace(/\D/g, '').slice(0, 4)
          const n = Math.min(Math.min(MAX, max), Number(digits || '0'))
          el.value = String(n)
          set(n)
        }}
        onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
      />
      <button type="button" class="step-btn" aria-label={`More ${label}`} disabled={value >= max} onClick={() => set(value + 1)}>
        +
      </button>
    </div>
  )
}

interface RowsProps {
  currency: Currency
  counts: Record<string, number>
  onChange: (value: number, count: number) => void
}

/** One stepper row per denomination, notes then coins, with a subtotal. */
export function CountRows({ currency, counts, onChange }: RowsProps) {
  const ordered = [
    ...currency.denominations.filter((d) => d.type === 'note'),
    ...currency.denominations.filter((d) => d.type === 'coin'),
  ]
  return (
    <ul class="count-rows">
      {ordered.map((d) => {
        const n = counts[String(d.value)] ?? 0
        return (
          <li key={d.value} class="count-row">
            <Chip denom={d} />
            <Stepper label={`${d.label} ${d.type}`} value={n} onChange={(c) => onChange(d.value, c)} />
            <span class="count-sub">{money(d.value * n, currency.code)}</span>
          </li>
        )
      })}
    </ul>
  )
}
