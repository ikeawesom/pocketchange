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
const MIN_DAYS = 7
const SLOT_MIN = 36 // narrowest day slot before the chart scrolls sideways
const BAR_MAX = 24
const VIEW_MIN = 320
const CHART_H = 176
const PLOT_TOP = 12
const PLOT_H = 124
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface Props {
  items: Payment[]
  home: string
  start?: string
  end?: string
}

function Daily({ items, home, start, end }: Props) {
  const { days, excluded } = dailyBuckets(items, home, exponentOf, { start, end, minDays: MIN_DAYS })
  const [sel, setSel] = useState<string | null>(null)
  if (days.length === 0) return <p class="pay-empty">No payments yet</p>
  const now = new Date()
  const max = Math.max(1, ...days.map((d) => d.total))
  const ticks = [max, Math.round(max / 2), 0]
  const labels = ticks.map((t) => money(t, home))
  const gutter = Math.max(...labels.map((l) => l.length)) * 6 + 10
  const W = Math.max(days.length * SLOT_MIN + gutter, VIEW_MIN)
  const slot = (W - gutter - 6) / days.length
  const barW = Math.min(BAR_MAX, slot - 10)
  const every = Math.ceil(24 / slot)
  const base = PLOT_TOP + PLOT_H
  const latest = [...days].reverse().find((d) => d.total > 0)
  const picked = days.find((d) => d.day === sel) ?? latest
  const readout = picked ? `${dayLabel(picked.day, now)}: ${money(picked.total, home)}` : 'No rated spending yet'
  return (
    <>
      <p class="ts-readout caps" aria-live="polite">
        {readout}
      </p>
      <div class="ts-scroll">
        <svg
          class="ts-chart"
          viewBox={`0 0 ${W} ${CHART_H}`}
          style={{ minWidth: `${days.length * SLOT_MIN + gutter}px` }}
          role="group"
          aria-label="Spending per day"
        >
          <rect class="ts-panel" x={0} y={0} width={W} height={CHART_H} rx={12} />
          {ticks.map((t, i) => {
            const y = PLOT_TOP + PLOT_H - (t / max) * PLOT_H
            return (
              <g key={i}>
                <line class={i === 2 ? 'ts-base' : 'ts-grid'} x1={gutter} x2={W - 6} y1={y} y2={y} />
                <text class="ts-tick" x={gutter - 6} y={y + 3}>
                  {labels[i]}
                </text>
              </g>
            )
          })}
          {days.map((d, i) => {
            const h = d.total > 0 ? Math.max(3, Math.round((d.total / max) * PLOT_H)) : 0
            const x = gutter + i * slot
            const cx = x + slot / 2
            const month = i === 0 || d.day.slice(8) === '01'
            const on = picked?.day === d.day
            return (
              <g key={d.day}>
                {h > 0 ? (
                  <rect class="ts-bar" data-on={on} x={cx - barW / 2} y={base - h} width={barW} height={h} rx={3} />
                ) : (
                  <rect class="ts-stub" data-on={on} x={cx - barW / 2} y={base - 2} width={barW} height={2} rx={1} />
                )}
                {/* full-slot, full-height hit target (>= 44px) so empty and short days are still tappable */}
                <rect
                  class="ts-hit"
                  x={x}
                  y={0}
                  width={slot}
                  height={base + 4}
                  tabIndex={0}
                  role="button"
                  aria-label={`${dayLabel(d.day, now)}: ${money(d.total, home)}`}
                  onClick={() => setSel(d.day)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(d.day))}
                />
                {i % every === 0 && (
                  <text class="ts-axis" x={cx} y={base + 16}>
                    {Number(d.day.slice(8))}
                  </text>
                )}
                {month && (
                  <text class="ts-axis ts-month" x={cx} y={base + 30}>
                    {MONTHS[Number(d.day.slice(5, 7)) - 1]}
                    {d.day.slice(5, 7) === '01' && i > 0 ? ` ${d.day.slice(0, 4)}` : ''}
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
