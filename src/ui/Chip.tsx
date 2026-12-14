import type { Currency } from '../data/schema.ts'
import type { Denomination } from '../engine/types.ts'
import { groupDigits } from '../lib/money.ts'

interface Props {
  denom: Denomination
  count?: number
  big?: boolean
  /** Position in its tray; staggers the drop-in (see .tray-chips .chip). */
  index?: number
}

/** Notes are wide rounded rectangles, coins are circles, in the true colour. */
export function Chip({ denom, count = 1, big = false, index = 0 }: Props) {
  const text = groupDigits(denom.label)
  const label = count > 1 ? `${count} x ${text} ${denom.type}` : `${text} ${denom.type}`
  return (
    <span
      class={`chip chip-${denom.type}${big ? ' chip-big' : ''}`}
      style={{ background: denom.color, '--i': index }}
      data-ink={denom.ink}
      data-long={denom.type === 'coin' && text.length > 4 ? '' : undefined}
      role="img"
      aria-label={label}
    >
      <span class="chip-label" aria-hidden="true">
        {text}
      </span>
      {count > 1 && (
        <span class="chip-count" aria-hidden="true">
          x{count}
        </span>
      )}
    </span>
  )
}

export function denomFor(currency: Currency, value: number): Denomination | undefined {
  return currency.denominations.find((d) => d.value === value)
}
