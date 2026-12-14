import { money } from './lib/money.ts'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from './data/index.ts'
import { clampPick, customOption, pickTotal, type Pick } from './engine/custom.ts'
import { solve } from './engine/engine.ts'
import { pressKey, toMinor } from './lib/keypad.ts'
import { noticesFor } from './lib/notices.ts'
import type { Wallet } from './engine/types.ts'
import { isString, readJSON, writeJSON } from './lib/storage.ts'
import { useRoute } from './lib/router.ts'
import { rateFor } from './rates/rates.ts'
import { AppStateProvider, useAppRates, useAppState } from './state/AppState.tsx'
import { defaultLowThreshold, isLow, isoDay, total } from './wallet/wallet.ts'
import { CurrencySheet } from './ui/CurrencySheet.tsx'
import { GuideSheet } from './ui/GuideSheet.tsx'
import { LowCashBar } from './ui/LowCashBar.tsx'
import { Onboarding } from './ui/Onboarding.tsx'
import { PaidSheet } from './ui/PaidSheet.tsx'
import { PayScreen } from './ui/PayScreen.tsx'
import { SettingsSheet } from './ui/SettingsSheet.tsx'
import { TabBar } from './ui/TabBar.tsx'
import { WalletSheet } from './ui/WalletSheet.tsx'

type SheetName = 'currency' | 'guide' | 'settings' | 'wallet' | 'onboarding' | 'paid' | null

const DEFAULT_CODE = 'THB'
const known = (code: string) => ALL_CURRENCIES.some((c) => c.code === code)
const byCode = (code: string) => ALL_CURRENCIES.find((c) => c.code === code) ?? ALL_CURRENCIES[0]

function Shell() {
  const app = useAppState()
  const rates = useAppRates()
  const { home } = app
  const [code, setCode] = useState(() => {
    const saved = readJSON('currency', isString, DEFAULT_CODE)
    return known(saved) ? saved : DEFAULT_CODE
  })
  const [input, setInput] = useState('')
  const [optIdx, setOptIdx] = useState(0)
  // "My own" hand-over: not persisted, cleared at price 0 and on currency change.
  const [customMode, setCustomMode] = useState(false)
  const [pick, setPick] = useState<Pick>({})
  const [onbMode, setOnbMode] = useState<'first' | 'setup'>('first')
  const [sheet, setSheet] = useState<SheetName>(() =>
    readJSON('onboarding', isString, '') === '' ? 'onboarding' : null,
  )
  const route = useRoute()
  const trip = useMemo(() => {
    const t = app.trips.find((x) => x.id === app.activeTrip)
    return t ? { name: t.name, currencies: t.currencies } : null
  }, [app.trips, app.activeTrip])

  const currency = byCode(code)
  const homeCurrency = byCode(home)
  const minorUnits = currency.minorUnits
  const today = isoDay(new Date())

  const wallet: Wallet | null = app.wallets[code] ?? null
  const lowThreshold = app.lowCash[code] > 0 ? app.lowCash[code] : defaultLowThreshold(currency)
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

  const saveWallet = (c: string, w: Wallet | null) => app.setWallet(c, w)
  const pickHome = (next: string) => app.setHome(next)
  const setLow = (minor: number | null) => app.setLowCash(code, minor ?? 0)

  const finishOnboarding = (c: string, w: Wallet) => {
    saveWallet(c, w)
    if (onbMode === 'first') writeJSON('onboarding', 'done')
    close()
  }
  const skipOnboarding = () => {
    if (onbMode === 'first') writeJSON('onboarding', 'skipped')
    close()
  }

  // Called once the payment is recorded: clear the price (re-solving it against the
  // updated wallet would show a different plan for a purchase that is already paid).
  const donePaid = () => {
    setInput('')
    setOptIdx(0)
    setPick({})
    setCustomMode(false)
    close()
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
      {sheet === 'paid' && option && (
        <PaidSheet currency={currency} option={option} price={due} wallet={wallet} today={today} onDone={donePaid} onClose={close} />
      )}
    </div>
  )
}

export function App() {
  return (
    <AppStateProvider>
      <Shell />
    </AppStateProvider>
  )
}
