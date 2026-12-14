import type { ComponentChildren } from 'preact'
import type { Currency } from '../data/schema.ts'
import type { ComboItem } from '../engine/types.ts'
import { Chip, denomFor } from './Chip.tsx'

interface Props {
  title: string
  total: ComponentChildren
  items: ComboItem[]
  currency: Currency
  empty: string
  badge?: ComponentChildren
  /** Changes when the shown option changes, so the chips drop in again. */
  animKey?: string
  tone?: 'out' | 'back'
}

/** One half of the boarding-pass ticket. */
export function Tray({ title, total, items, currency, empty, badge, animKey, tone = 'out' }: Props) {
  return (
    <section class={`tray tray-${tone}`} aria-label={title}>
      <div class="tray-head">
        <div class="tray-titles">
          <h2 class="tray-title">{title}</h2>
          {badge}
        </div>
        <span class="tray-total">{total}</span>
      </div>
      <div class="tray-chips" key={animKey}>
        {items.length === 0 && <span class="tray-empty">{empty}</span>}
        {items.map((it, i) => {
          const d = denomFor(currency, it.value)
          return d ? <Chip key={it.value} denom={d} count={it.count} index={i} /> : null
        })}
      </div>
    </section>
  )
}
