// Per-trip stats: sliding tabs "Daily" (one Monday-Sunday week at a time) and "By category". Home-currency totals.
import { useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import { money } from '../../lib/money.ts'
import { CATEGORY_LABEL } from '../../model/types.ts'
import type { Payment } from '../../model/types.ts'
import { ChevronLeft, ChevronRight } from '../Icons.tsx'
import { dayLabel } from '../wallet/walletView.ts'
import { categoryTotals, chartWeeks, dayOf, weekLabel } from './tripView.ts'
import '../payments.css'

type Tab = 'daily' | 'category'
const TABS: { id: Tab; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'category', label: 'By category' },
]

const exponentOf = (code: string) => ALL_CURRENCIES.find((c) => c.code === code)?.minorUnits ?? 2
const BAR_MAX = 24
const VIEW_W = 340
const CHART_H = 176
const PLOT_TOP = 12
const PLOT_H = 124
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

interface Props {
  items: Payment[]
  home: string
  start?: string
  end?: string
}

function Daily({ items, home, start, end }: Props) {
  const now = new Date()
  const { weeks, excluded, initial } = chartWeeks(items, home, exponentOf, { start, end, today: dayOf(now.getTime()) })
  const [shown, setShown] = useState<number | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  if (weeks.length === 0) return <p class="pay-empty">No payments yet</p>
  const idx = Math.min(shown ?? initial, weeks.length - 1)
  const { monday, days } = weeks[idx]
  const label = weekLabel(monday, now.getFullYear())
  // One scale across all weeks, so weeks compare.
  const max = Math.max(1, ...weeks.flatMap((w) => w.days.map((d) => d.total)))
  const ticks = [max, Math.round(max / 2), 0]
  const labels = ticks.map((t) => money(t, home))
  const gutter = Math.max(...labels.map((l) => l.length)) * 6 + 10
  const slot = (VIEW_W - gutter - 6) / 7
  const barW = Math.min(BAR_MAX, slot - 10)
  const base = PLOT_TOP + PLOT_H
  const latest = [...days].reverse().find((d) => d.total > 0)
  const picked = days.find((d) => d.day === sel && d.inRange) ?? latest
  const readout = picked ? `${dayLabel(picked.day, now)}: ${money(picked.total, home)}` : 'No spending this week'
  return (
    <>
      <div class="ts-week">
        <button type="button" class="icon-btn" aria-label="Previous week" disabled={idx === 0} onClick={() => setShown(idx - 1)}>
          <ChevronLeft />
        </button>
        <span class="ts-week-label" aria-live="polite">
          {label}
        </span>
        <button type="button" class="icon-btn" aria-label="Next week" disabled={idx === weeks.length - 1} onClick={() => setShown(idx + 1)}>
          <ChevronRight />
        </button>
      </div>
      <p class="ts-readout caps" aria-live="polite">
        {readout}
      </p>
      <svg class="ts-chart" viewBox={`0 0 ${VIEW_W} ${CHART_H}`} role="group" aria-label={`Spending per day, ${label}`}>
        <rect class="ts-panel" x={0} y={0} width={VIEW_W} height={CHART_H} rx={12} />
        {ticks.map((t, i) => {
          const y = PLOT_TOP + PLOT_H - (t / max) * PLOT_H
          return (
            <g key={i}>
              <line class={i === 2 ? 'ts-base' : 'ts-grid'} x1={gutter} x2={VIEW_W - 6} y1={y} y2={y} />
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
          const on = picked?.day === d.day
          return (
            <g key={d.day} class={d.inRange ? undefined : 'ts-out'}>
              {h > 0 ? (
                <rect class="ts-bar" data-on={on} x={cx - barW / 2} y={base - h} width={barW} height={h} rx={3} />
              ) : (
                <rect class="ts-stub" data-on={on} x={cx - barW / 2} y={base - 2} width={barW} height={2} rx={1} />
              )}
              {/* full-slot, full-height hit target (>= 44px) so empty and short days are still tappable */}
              {d.inRange && (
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
              )}
              <text class="ts-axis ts-letter" x={cx} y={base + 16}>
                {LETTERS[i]}
              </text>
              <text class="ts-axis" x={cx} y={base + 30}>
                {Number(d.day.slice(8))}
              </text>
            </g>
          )
        })}
      </svg>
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
