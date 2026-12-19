// Per-trip stats: sliding tabs "Daily" (bar per day) and "By category". Home-currency totals.
import { useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import { money } from '../../lib/money.ts'
import { CATEGORY_LABEL } from '../../model/types.ts'
import type { Payment } from '../../model/types.ts'
import { dayLabel } from '../wallet/walletView.ts'
import { categoryTotals, dailyBuckets } from './tripView.ts'
import '../payments.css'

type Tab = 'daily' | 'category'
const TABS: { id: Tab; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'category', label: 'By category' },
]

const exponentOf = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)?.minorUnits ?? 2
const BAR_W = 28
const CHART_H = 160
const PLOT_H = 130

interface Props {
  items: Payment[]
  home: string
  start?: string
  end?: string
}

function Daily({ items, home, start, end }: Props) {
  const { days, excluded } = dailyBuckets(items, home, exponentOf, { start, end })
  const [sel, setSel] = useState<string | null>(null)
  if (days.length === 0) return <p class="pay-empty">No payments yet</p>
  const max = Math.max(1, ...days.map((d) => d.total))
  const picked = days.find((d) => d.day === sel)
  const w = days.length * BAR_W
  const every = Math.ceil(days.length / 8)
  return (
    <>
      <p class="ts-readout caps" aria-live="polite">
        {picked ? `${dayLabel(picked.day, new Date())}: ${money(picked.total, home)}` : 'Tap a bar for that day'}
      </p>
      <div class="ts-scroll">
        <svg class="ts-chart" viewBox={`0 0 ${w} ${CHART_H}`} width={Math.max(w, 280)} height={CHART_H} role="group" aria-label="Spending per day">
          {days.map((d, i) => {
            const h = d.total > 0 ? Math.max(3, Math.round((d.total / max) * PLOT_H)) : 0
            const x = i * BAR_W
            return (
              <g key={d.day}>
                <rect
                  class="ts-bar"
                  data-on={sel === d.day}
                  x={x + 4}
                  y={PLOT_H - h + 4}
                  width={BAR_W - 8}
                  height={h}
                  rx={3}
                  tabIndex={0}
                  role="button"
                  aria-label={`${dayLabel(d.day, new Date())}: ${money(d.total, home)}`}
                  onClick={() => setSel(d.day)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(d.day))}
                />
                {/* wider invisible hit area so empty and short days are still tappable */}
                <rect x={x} y={0} width={BAR_W} height={PLOT_H + 4} fill="transparent" onClick={() => setSel(d.day)} />
                {i % every === 0 && (
                  <text class="ts-axis" x={x + BAR_W / 2} y={CHART_H - 8}>
                    {Number(d.day.slice(8))}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      {excluded > 0 && (
        <p class="fineprint ts-note">
          {excluded} {excluded === 1 ? 'payment has' : 'payments have'} no exchange rate and {excluded === 1 ? 'is' : 'are'} left out.
        </p>
      )}
    </>
  )
}

function ByCategory({ items, home }: Props) {
  const { rows, excluded } = categoryTotals(items, home, exponentOf)
  if (rows.length === 0 && excluded === 0) return <p class="pay-empty">No payments yet</p>
  return (
    <>
      <ul class="ts-cats">
        {rows.map((r) => (
          <li key={r.category}>
            <div class="ts-cat-top">
              <span>{CATEGORY_LABEL[r.category]}</span>
              <span class="pay-ic">
                {money(r.total, home)} · {r.share}%
              </span>
            </div>
            <div class="ts-track" role="img" aria-label={`${CATEGORY_LABEL[r.category]}: ${money(r.total, home)}, ${r.share}% of spending`}>
              <div class="ts-fill" style={{ width: `${r.share}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {excluded > 0 && (
        <p class="fineprint ts-note">
          {excluded} {excluded === 1 ? 'payment has' : 'payments have'} no exchange rate and {excluded === 1 ? 'is' : 'are'} left out.
        </p>
      )}
    </>
  )
}

export function TripStats(props: Props) {
  const [tab, setTab] = useState<Tab>('daily')
  const idx = TABS.findIndex((t) => t.id === tab)
  const move = (e: KeyboardEvent) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return
    e.preventDefault()
    const next = TABS[(idx + 1) % TABS.length].id
    setTab(next)
    ;(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=tab]')[(idx + 1) % TABS.length]?.focus()
  }
  return (
    <section class="ts" aria-label="Spending stats">
      <div class="seg" role="tablist" aria-label="Stats view" onKeyDown={move}>
        <span
          class="seg-pill"
          aria-hidden="true"
          style={{
            left: 'var(--s1)',
            width: 'calc((100% - var(--s1) * 3) / 2)',
            transform: `translateX(${idx === 0 ? '0' : 'calc(100% + var(--s1))'})`,
          }}
        />
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tab === 'daily' ? <Daily {...props} /> : <ByCategory {...props} />}</div>
    </section>
  )
}
