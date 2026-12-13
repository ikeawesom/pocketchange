import type { ComponentChildren } from 'preact'
import type { Currency } from '../data/schema.ts'
import type { ComboItem } from '../engine/types.ts'
import { Chip, denomFor } from './Chip.tsx'

interface Props {
  title: string
  total: string
  items: ComboItem[]
  currency: Currency
  empty: string
  badge?: ComponentChildren
}

export function Tray({ title, total, items, currency, empty, badge }: Props) {
  return (
    <section class="tray" aria-label={title}>
      <div class="tray-head">
        <div class="tray-titles">
          <h2 class="tray-title">{title}</h2>
          {badge}
        </div>
        <span class="tray-total">{total}</span>
      </div>
      <div class="tray-chips">
        {items.length === 0 && <span class="tray-empty">{empty}</span>}
        {items.map((it) => {
          const d = denomFor(currency, it.value)
          return d ? <Chip key={it.value} denom={d} count={it.count} /> : null
        })}
      </div>
    </section>
  )
}
