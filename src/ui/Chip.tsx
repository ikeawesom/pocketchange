import type { Currency } from '../data/schema.ts'
import type { Denomination } from '../engine/types.ts'

interface Props {
  denom: Denomination
  count?: number
  big?: boolean
}

/** Notes are wide rounded rectangles, coins are circles, in the true colour. */
export function Chip({ denom, count = 1, big = false }: Props) {
  const label = count > 1 ? `${count} x ${denom.label} ${denom.type}` : `${denom.label} ${denom.type}`
  return (
    <span
      class={`chip chip-${denom.type}${big ? ' chip-big' : ''}`}
      style={{ background: denom.color }}
      data-ink={denom.ink}
      role="img"
      aria-label={label}
    >
      <span class="chip-label" aria-hidden="true">
        {denom.label}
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
