import { money } from './lib/money.ts'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from './data/index.ts'
import { clampPick, customOption, pickTotal, type Pick } from './engine/custom.ts'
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
import { LowCashBar } from './ui/LowCashBar.tsx'
import { Onboarding } from './ui/Onboarding.tsx'
import { PaidSheet } from './ui/PaidSheet.tsx'
import { PayScreen } from './ui/PayScreen.tsx'
import { SettingsSheet } from './ui/SettingsSheet.tsx'
import { TabBar } from './ui/TabBar.tsx'
import { Toast } from './ui/Toast.tsx'
import { useActiveTrip } from './ui/useActiveTrip.ts'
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
  // "My own" hand-over: not persisted, cleared at price 0 and on currency change.
  const [customMode, setCustomMode] = useState(false)
  const [pick, setPick] = useState<Pick>({})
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
  const trip = useActiveTrip(route.name)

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
  const hasOptions = result.options.length > 0
  const myOwn = customMode && hasOptions
  const due = result.roundedTo ?? price
  const pickEff = useMemo(() => clampPick(pick, wallet), [pick, wallet])
  const custom = useMemo(
    () => (myOwn && price > 0 ? customOption(due, pickEff, currency.denominations) : null),
    [myOwn, price, due, pickEff, currency],
  )
  const option = myOwn ? (custom ?? undefined) : result.options[Math.min(optIdx, result.options.length - 1)]
  const switchIndex = myOwn ? result.options.length : Math.min(optIdx, Math.max(0, result.options.length - 1))

  useEffect(() => {
    if (price === 0) {
      setPick({})
      setCustomMode(false)
    }
  }, [price])

  const onSwitch = (i: number) => {
    if (i >= result.options.length) setCustomMode(true)
    else {
      setCustomMode(false)
      setOptIdx(i)
    }
  }
  const onPick = (value: number, count: number) => setPick({ ...pickEff, [String(value)]: count })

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
    setPick({})
    setCustomMode(false)
    setSheet(null)
  }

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
    setPick({})
    setCustomMode(false)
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

  const lowBar =
    wallet && isLow(wallet, currency, lowThreshold) ? (
      <LowCashBar totalText={money(total(wallet, currency), code)} onOpen={() => setSheet('wallet')} />
    ) : null

  return (
    <div class="app">
      {route.name === 'pay' ? (
        <PayScreen
          active={sheet === null}
          currency={currency}
          home={homeCurrency}
          input={input}
          price={price}
          result={result}
          option={option}
          index={switchIndex}
          customMode={myOwn}
          pick={pickEff}
          pickTotal={pickTotal(pickEff, currency.denominations)}
          due={due}
          notices={notices}
          wallet={wallet}
          rate={rate.rate}
          rateSource={rate.source}
          cache={rates.cache}
          trip={trip}
          lowBar={lowBar}
          onKey={press}
          onSwitch={onSwitch}
          onPick={onPick}
          onOpen={setSheet}
        />
      ) : (
        <>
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
          {lowBar}
        </>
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

      <TabBar route={route} />

      {sheet === 'currency' && (
        <CurrencySheet currencies={ALL_CURRENCIES} current={code} tripCodes={trip?.currencies} onPick={pickCurrency} onClose={close} />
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
