import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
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
  onOpen: (sheet: 'currency' | 'guide' | 'settings' | 'paid' | 'trips') => void
}

export function PayScreen(p: Props) {
  const { currency, option, price, result, customMode } = p
  const { trip } = p
  // Keypad is open by default; it only collapses once a result shows and the user is done typing.
  const [kpOpen, setKpOpen] = useState(true)
  const hasResult = price > 0 && result.options.length > 0
  const collapsed = hasResult && !kpOpen
  // Motion plays only on settle (hide keypad, option switch, My own pick, currency change), never per keystroke.
  const [settleN, setSettleN] = useState(0)
  const [settled, setSettled] = useState(false)
  const settle = () => {
    setSettleN((n) => n + 1)
    setSettled(true)
  }
  const prevCode = useRef(currency.code)
  useEffect(() => {
    if (prevCode.current === currency.code) return
    prevCode.current = currency.code
    settle()
  }, [currency.code])
  const done = () => {
    setKpOpen(false)
    settle()
  }

  const onKey = p.onKey
  useEffect(() => {
    if (!p.active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      if (e.key === 'Enter') {
        if (t && t.closest('a,[role=radio]')) return
        if (!hasResult) return
        e.preventDefault()
        done()
        return
      }
      let key: string | null = null
      if (/^[0-9]$/.test(e.key) || e.key === '.') key = e.key
      else if (e.key === 'Backspace') key = 'back'
      else if (e.key === 'Escape') key = 'clear'
      if (key === null) return
      e.preventDefault()
      setKpOpen(true)
      setSettled(false)
      onKey(key)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [p.active, onKey, hasResult])

  const press = (key: string) => {
    setKpOpen(true)
    setSettled(false)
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
  const animKey = String(settleN)
  const paidShown = price > 0 && !!option
  const fmt = (n: number) => money(n, code)
  const priceText = `${currency.symbol}${p.input === '' ? '0' : formatTyped(p.input)}`

  return (
    <>
      <TopBar currency={currency} tripName={trip?.name ?? null} onOpen={p.onOpen} />

      <div class="pay-top" data-tour="pay-price">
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
          hasResult={hasResult}
          onChange={(i) => {
            if (hasResult) setKpOpen(false)
            settle()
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
              settle()
              p.onPick(v, c)
            }}
          />
        )}

        <div class="ticket" data-tour="pay-trays">
          <Tray
            title="Hand over"
            tone="out"
            animKey={animKey}
            animate={settled}
            total={showHand ? <CountUp key={animKey} value={handTotal} format={fmt} animate={settled} /> : ''}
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
            animate={settled}
            total={
              showChange ? option.overpay === 0 ? 'No change' : <CountUp key={animKey} value={option.overpay} format={fmt} animate={settled} /> : ''
            }
            items={showChange ? option.change : []}
            currency={currency}
            empty={showChange ? 'Exact amount - nothing comes back' : '-'}
          />
        </div>
      </main>

      {p.lowBar}

      <Keypad
        minorUnits={currency.minorUnits}
        code={code}
        onKey={press}
        collapsed={collapsed}
        canDone={hasResult}
        onDone={done}
      />

      {collapsed && (
        <div class="pay-bar" data-tour="pay-done">
          <button
            type="button"
            class={`pay-bar-edit${paidShown ? '' : ' pay-bar-edit-wide'}`}
            aria-expanded="false"
            onClick={() => setKpOpen(true)}
          >
            <span>Edit amount</span>
            <strong>{priceText}</strong>
          </button>
          {paidShown && (
            <button type="button" class="btn btn-primary pay-bar-paid" onClick={() => p.onOpen('paid')}>
              Paid {money(p.due, code)}
            </button>
          )}
        </div>
      )}
    </>
  )
}
