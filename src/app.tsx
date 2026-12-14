import { money } from './lib/money.ts'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from './data/index.ts'
import { solve } from './engine/engine.ts'
import { pressKey, toMinor } from './lib/keypad.ts'
import { noticesFor } from './lib/notices.ts'
import type { Wallet } from './engine/types.ts'
import { isPositiveNumber, isString, readJSON, remove, writeJSON } from './lib/storage.ts'
import { useRoute } from './lib/router.ts'
import { rateFor } from './rates/rates.ts'
import { useRates } from './rates/useRates.ts'
import { defaultLowThreshold, isLow, isoDay, sanitizeWallet, total } from './wallet/wallet.ts'
import { CurrencySheet } from './ui/CurrencySheet.tsx'
import { GuideSheet } from './ui/GuideSheet.tsx'
import { Keypad } from './ui/Keypad.tsx'
import { LowCashBar } from './ui/LowCashBar.tsx'
import { Onboarding } from './ui/Onboarding.tsx'
import { OptionSwitcher } from './ui/OptionSwitcher.tsx'
import { PaidSheet } from './ui/PaidSheet.tsx'
import { PriceDisplay } from './ui/PriceDisplay.tsx'
import { RatesLine } from './ui/RatesLine.tsx'
import { SettingsSheet } from './ui/SettingsSheet.tsx'
import { TabBar } from './ui/TabBar.tsx'
import { Toast } from './ui/Toast.tsx'
import { TopBar } from './ui/TopBar.tsx'
import { Tray } from './ui/Tray.tsx'
import { WalletSheet } from './ui/WalletSheet.tsx'

type SheetName = 'currency' | 'guide' | 'settings' | 'wallet' | 'onboarding' | 'paid' | null

const DEFAULT_CODE = 'THB'
const DEFAULT_HOME = 'SGD'
const known = (code: string) => ALL_CURRENCIES.some((c) => c.code === code)
const byCode = (code: string) => ALL_CURRENCIES.find((c) => c.code === code) ?? ALL_CURRENCIES[0]

interface ToastState {
  id: number
  message: string
  undo?: { code: string; wallet: Wallet }
}

export function App() {
  const [code, setCode] = useState(() => {
    const saved = readJSON('currency', isString, DEFAULT_CODE)
    return known(saved) ? saved : DEFAULT_CODE
  })
  const [input, setInput] = useState('')
  const [optIdx, setOptIdx] = useState(0)
  const [home, setHome] = useState(() => {
    const saved = readJSON('home', isString, DEFAULT_HOME)
    return known(saved) ? saved : DEFAULT_HOME
  })
  const [onbMode, setOnbMode] = useState<'first' | 'setup'>('first')
  const [sheet, setSheet] = useState<SheetName>(() =>
    readJSON('onboarding', isString, '') === '' ? 'onboarding' : null,
  )
  // Wallets and low-cash thresholds load lazily per code; a null wallet = not tracking.
  const [wallets, setWallets] = useState<Record<string, Wallet | null>>({})
  const [lows, setLows] = useState<Record<string, number>>({})
  const [toast, setToast] = useState<ToastState | null>(null)
  const rates = useRates(home)
  const route = useRoute()

  const currency = byCode(code)
  const homeCurrency = byCode(home)
  const minorUnits = currency.minorUnits
  const today = isoDay(new Date())

  const wallet = useMemo<Wallet | null>(
    () =>
      code in wallets
        ? wallets[code]
        : sanitizeWallet(readJSON('wallet.' + code, (_v): _v is unknown => true, null), currency),
    [wallets, code, currency],
  )
  const lowThreshold = useMemo(() => {
    const v = code in lows ? lows[code] : readJSON('lowCash.' + code, isPositiveNumber, 0)
    return Number.isInteger(v) && v > 0 ? v : defaultLowThreshold(currency)
  }, [lows, code, currency])
  const lowIsCustom = lowThreshold !== defaultLowThreshold(currency)

  const price = toMinor(input, minorUnits)
  const result = useMemo(() => solve(price, code, wallet ?? undefined), [price, code, wallet])
  const rate = rateFor(code, home, rates.cache, rates.overrides)
  const notices = noticesFor(result, currency)
  const option = result.options[Math.min(optIdx, result.options.length - 1)]

  const press = (key: string) => {
    setInput((prev) => pressKey(prev, key, minorUnits))
    setOptIdx(0)
  }

  const pickCurrency = (next: string) => {
    if (next !== code) {
      setCode(next)
      writeJSON('currency', next)
    }
    setInput('')
    setOptIdx(0)
    setSheet(null)
  }

  // Physical keyboard: digits, ".", Backspace, Escape (clear). Off while a sheet is open.
  useEffect(() => {
    if (sheet !== null || route.name !== 'pay') return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
      let key: string | null = null
      if (/^[0-9]$/.test(e.key) || e.key === '.') key = e.key
      else if (e.key === 'Backspace') key = 'back'
      else if (e.key === 'Escape') key = 'clear'
      if (key === null) return
      e.preventDefault()
      setInput((prev) => pressKey(prev, key, minorUnits))
      setOptIdx(0)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, route.name, minorUnits])

  const close = () => setSheet(null)

  const saveWallet = (c: string, w: Wallet | null) => {
    setWallets((prev) => ({ ...prev, [c]: w }))
    if (w) writeJSON('wallet.' + c, w)
    else remove('wallet.' + c)
  }

  const pickHome = (next: string) => {
    setHome(next)
    writeJSON('home', next)
  }

  const setLow = (minor: number | null) => {
    setLows((prev) => ({ ...prev, [code]: minor ?? 0 }))
    if (minor === null) remove('lowCash.' + code)
    else writeJSON('lowCash.' + code, minor)
  }

  const finishOnboarding = (c: string, w: Wallet) => {
    saveWallet(c, w)
    if (onbMode === 'first') writeJSON('onboarding', 'done')
    close()
  }
  const skipOnboarding = () => {
    if (onbMode === 'first') writeJSON('onboarding', 'skipped')
    close()
  }

  const confirmPaid = (next: Wallet, drift: boolean) => {
    if (!wallet) return
    saveWallet(code, next)
    // Clear the price: re-solving it against the updated wallet would show a
    // different plan for a purchase that is already paid.
    setInput('')
    setOptIdx(0)
    close()
    setToast({
      id: Date.now(),
      message: drift
        ? 'Wallet updated - check your cash, it held less than you handed over'
        : 'Wallet updated',
      undo: { code, wallet },
    })
  }
  const undoPaid = () => {
    if (toast?.undo) saveWallet(toast.undo.code, toast.undo.wallet)
    setToast(null)
  }

  return (
    <div class="app">
      <TopBar currency={currency} onOpen={setSheet} />
      {route.name === 'pay' ? (
        <>
      <div class="rates-line">
        <RatesLine
          currency={currency}
          home={homeCurrency}
          price={price}
          rate={rate.rate}
          source={rate.source}
          cache={rates.cache}
          onOpen={() => setSheet('settings')}
        />
      </div>

      <main class="main">
        <PriceDisplay input={input} currency={currency} />

        <div class="notices" role="status" aria-live="polite">
          {notices.map((n) => (
            <p key={n.text} class={`notice notice-${n.kind}`}>
              {n.text}
            </p>
          ))}
        </div>

        <OptionSwitcher options={result.options} index={optIdx} onChange={setOptIdx} />

        <Tray
          title="Hand over"
          total={option ? money(option.pay, code) : ''}
          items={option?.handOver ?? []}
          currency={currency}
          empty="Type a price"
          badge={<span class="tray-badge">{wallet ? 'Using your wallet' : 'Not tracking cash'}</span>}
        />
        <div class="perforation" aria-hidden="true" />
        <Tray
          title="You get back"
          total={option && price > 0 ? (option.overpay === 0 ? 'No change' : money(option.overpay, code)) : ''}
          items={option?.change ?? []}
          currency={currency}
          empty={option && price > 0 ? 'Exact amount - nothing comes back' : '-'}
        />
        {wallet && price > 0 && option && (
          <button type="button" class="btn btn-primary btn-block" onClick={() => setSheet('paid')}>
            Paid {money(option.pay, code)}
          </button>
        )}
      </main>
        </>
      ) : (
        <main class="main">
          <section class="placeholder">
            <h1>{route.name === 'trips' ? 'Trips' : route.name === 'wallet' ? 'Wallet' : 'Settings'}</h1>
            <p class="muted">Coming in this redesign.</p>
            {route.name === 'wallet' && (
              <button type="button" class="btn" onClick={() => setSheet('wallet')}>
                Open {code} wallet
              </button>
            )}
            {route.name === 'settings' && (
              <button type="button" class="btn" onClick={() => setSheet('settings')}>
                Open settings
              </button>
            )}
          </section>
        </main>
      )}

      {wallet && isLow(wallet, currency, lowThreshold) && (
        <LowCashBar totalText={money(total(wallet, currency), code)} onOpen={() => setSheet('wallet')} />
      )}
      {toast && (
        <Toast
          id={toast.id}
          message={toast.message}
          actionLabel={toast.undo ? 'Undo' : undefined}
          onAction={toast.undo ? undoPaid : undefined}
          onDismiss={() => setToast(null)}
        />
      )}

      {route.name === 'pay' && <Keypad minorUnits={minorUnits} onKey={press} />}
      <TabBar route={route} />

      {sheet === 'currency' && (
        <CurrencySheet currencies={ALL_CURRENCIES} current={code} onPick={pickCurrency} onClose={close} />
      )}
      {sheet === 'guide' && <GuideSheet currency={currency} onClose={close} />}
      {sheet === 'settings' && (
        <SettingsSheet
          currency={currency}
          home={homeCurrency}
          source={rate.source}
          rate={rate.rate}
          cache={rates.cache}
          refreshing={rates.refreshing}
          error={rates.error}
          hasWallet={wallet !== null}
          lowThreshold={lowThreshold}
          lowIsCustom={lowIsCustom}
          onHome={pickHome}
          onRefresh={rates.refresh}
          onManual={(r) => rates.setOverride(code, r)}
          onLow={setLow}
          onClose={close}
        />
      )}
      {sheet === 'wallet' && (
        <WalletSheet
          currency={currency}
          home={homeCurrency}
          rate={rate.rate}
          wallet={wallet}
          today={today}
          onSave={(w) => saveWallet(code, w)}
          onStop={() => {
            saveWallet(code, null)
            close()
          }}
          onSetup={() => {
            setOnbMode('setup')
            setSheet('onboarding')
          }}
          onClose={close}
        />
      )}
      {sheet === 'onboarding' && (
        <Onboarding
          initialCode={code}
          startStep={onbMode === 'setup' ? 2 : 1}
          home={home}
          rateOf={(c) => rateFor(c, home, rates.cache, rates.overrides).rate}
          today={today}
          onDone={finishOnboarding}
          onSkip={skipOnboarding}
        />
      )}
      {sheet === 'paid' && wallet && option && (
        <PaidSheet currency={currency} option={option} wallet={wallet} today={today} onConfirm={confirmPaid} onClose={close} />
      )}
    </div>
  )
}
