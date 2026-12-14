import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import type { Currency } from '../data/schema.ts'
import type { Pick } from '../engine/custom.ts'
import type { Notice } from '../lib/notices.ts'
import type { PayOption, SolveResult, Wallet } from '../engine/types.ts'
import { money } from '../lib/money.ts'
import type { RatesCache } from '../rates/rates.ts'
import { CountUp } from './CountUp.tsx'
import { CustomPicker } from './CustomPicker.tsx'
import { Keypad } from './Keypad.tsx'
import { OptionSwitcher } from './OptionSwitcher.tsx'
import { PriceDisplay, formatTyped } from './PriceDisplay.tsx'
import { RatesLine } from './RatesLine.tsx'
import { TopBar } from './TopBar.tsx'
import { Tray } from './Tray.tsx'
import type { ComboItem } from '../engine/types.ts'

interface Props {
  /** false while a sheet is open: the physical keyboard is off. */
  active: boolean
  currency: Currency
  home: Currency
  input: string
  price: number
  result: SolveResult
  /** The shown option: engine or valid My own; undefined when none. */
  option: PayOption | undefined
  /** Switcher position; options.length = My own. */
  index: number
  customMode: boolean
  pick: Pick
  pickTotal: number
  due: number
  notices: Notice[]
  wallet: Wallet | null
  rate: number
  rateSource: 'same' | 'manual' | 'live' | 'none'
  cache: RatesCache | null
  /** Active trip (name only is shown); null = No trip. */
  trip: { name: string } | null
  lowBar: ComponentChildren
  onKey: (key: string) => void
  onSwitch: (i: number) => void
  onPick: (value: number, count: number) => void
  onOpen: (sheet: 'currency' | 'guide' | 'settings' | 'paid') => void
}

export function PayScreen(p: Props) {
  const { currency, option, price, result, customMode } = p
  const { trip } = p
  // Keypad is open by default; it only collapses once a result shows and the user is done typing.
  const [kpOpen, setKpOpen] = useState(true)
  const hasResult = price > 0 && result.options.length > 0
  const collapsed = hasResult && !kpOpen

  const onKey = p.onKey
  useEffect(() => {
    if (!p.active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      let key: string | null = null
      if (/^[0-9]$/.test(e.key) || e.key === '.') key = e.key
      else if (e.key === 'Backspace') key = 'back'
      else if (e.key === 'Escape') key = 'clear'
      if (key === null) return
      e.preventDefault()
      setKpOpen(true)
      onKey(key)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [p.active, onKey])

  const press = (key: string) => {
    setKpOpen(true)
    p.onKey(key)
  }

  const code = currency.code
  const showChange = price > 0 && option !== undefined
  const pickItems: ComboItem[] = currency.denominations
    .map((d) => ({ value: d.value, count: p.pick[String(d.value)] ?? 0 }))
    .filter((i) => i.count > 0)
  const handItems = customMode ? pickItems : (option?.handOver ?? [])
  const handTotal = customMode ? p.pickTotal : (option?.pay ?? 0)
  const showHand = customMode ? p.pickTotal > 0 : option !== undefined
  const animKey = `${customMode ? 'c' : p.index}-${hasResult ? 1 : 0}`
  const fmt = (n: number) => money(n, code)
  const priceText = `${currency.symbol}${p.input === '' ? '0' : formatTyped(p.input)}`

  return (
    <>
      <TopBar currency={currency} tripName={trip?.name ?? null} onOpen={p.onOpen} />

      <div class="pay-top">
        <PriceDisplay input={p.input} currency={currency} onEdit={collapsed ? () => setKpOpen(true) : undefined} />
        <div class="rates-line">
          <RatesLine
            currency={currency}
            home={p.home}
            price={price}
            rate={p.rate}
            source={p.rateSource}
            cache={p.cache}
            onOpen={() => p.onOpen('settings')}
          />
        </div>
      </div>

      <main class="main">
        <div class="notices" role="status" aria-live="polite">
          {p.notices.map((n) => (
            <p key={n.text} class={`notice notice-${n.kind}`}>
              {n.text}
            </p>
          ))}
        </div>

        <OptionSwitcher
          options={result.options}
          index={p.index}
          onChange={(i) => {
            if (hasResult) setKpOpen(false)
            p.onSwitch(i)
          }}
        />

        {customMode && hasResult && (
          <CustomPicker
            currency={currency}
            wallet={p.wallet}
            pick={p.pick}
            due={p.due}
            total={p.pickTotal}
            onChange={(v, c) => {
              setKpOpen(false)
              p.onPick(v, c)
            }}
          />
        )}

        <div class="ticket">
          <Tray
            title="Hand over"
            tone="out"
            animKey={animKey}
            total={showHand ? <CountUp value={handTotal} format={fmt} /> : ''}
            items={handItems}
            currency={currency}
            empty={customMode ? 'Pick notes above' : 'Type a price'}
            badge={<span class="tray-badge">{p.wallet ? 'Using your wallet' : 'Not tracking cash'}</span>}
          />
          <div class="perforation" aria-hidden="true" />
          <Tray
            title="You get back"
            tone="back"
            animKey={animKey}
            total={
              showChange ? option.overpay === 0 ? 'No change' : <CountUp value={option.overpay} format={fmt} /> : ''
            }
            items={showChange ? option.change : []}
            currency={currency}
            empty={showChange ? 'Exact amount - nothing comes back' : '-'}
          />
        </div>

        {p.wallet && price > 0 && option && (
          <button type="button" class="btn btn-primary btn-block btn-paid" onClick={() => p.onOpen('paid')}>
            Paid {money(p.due, code)}
          </button>
        )}
      </main>

      {p.lowBar}

      <Keypad
        minorUnits={currency.minorUnits}
        onKey={press}
        collapsed={collapsed}
        canCollapse={hasResult}
        priceText={priceText}
        onExpand={() => setKpOpen(true)}
        onCollapse={() => setKpOpen(false)}
      />
    </>
  )
}
