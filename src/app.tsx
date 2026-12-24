import { money } from './lib/money.ts'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from './data/index.ts'
import { clampPick, customOption, pickTotal, type Pick } from './engine/custom.ts'
import { solve } from './engine/engine.ts'
import { pressKey, toMinor } from './lib/keypad.ts'
import { noticesFor } from './lib/notices.ts'
import type { Wallet } from './engine/types.ts'
import { isString, readJSON, writeJSON } from './lib/storage.ts'
import { navigate, useRoute } from './lib/router.ts'
import { rateFor } from './rates/rates.ts'
import { AppStateProvider, useAppRates, useAppState } from './state/AppState.tsx'
import { defaultLowThreshold, isLow, isoDay, total } from './wallet/wallet.ts'
import { CurrencySheet } from './ui/CurrencySheet.tsx'
import { GuideSheet } from './ui/GuideSheet.tsx'
import { LowCashBar } from './ui/LowCashBar.tsx'
import { Onboarding } from './ui/onboarding/Onboarding.tsx'
import { PaidSheet } from './ui/PaidSheet.tsx'
import { PayScreen } from './ui/PayScreen.tsx'
import { SettingsScreen } from './ui/settings/SettingsScreen.tsx'
import { TripsScreen } from './ui/trips/TripsScreen.tsx'
import { WalletScreen } from './ui/wallet/WalletScreen.tsx'
import { TripPickerSheet } from './ui/TripPickerSheet.tsx'
import { TabBar } from './ui/TabBar.tsx'
import { TourHost } from './ui/tour/tour-host.tsx'
import { useTourState } from './ui/tour/use-tour-state.ts'

type SheetName = 'currency' | 'guide' | 'paid' | 'trips' | null

const known = (code: string) => ALL_CURRENCIES.some((c) => c.code === code)
const byCode = (code: string) => ALL_CURRENCIES.find((c) => c.code === code) ?? ALL_CURRENCIES[0]

function Shell() {
  const app = useAppState()
  const rates = useAppRates()
  const { home } = app
  // null = nothing saved yet, so Pay follows the home currency.
  const [picked, setPicked] = useState<string | null>(() => {
    const saved = readJSON('currency', isString, '')
    return known(saved) ? saved : null
  })
  const code = picked ?? home
  const [input, setInput] = useState('')
  const [optIdx, setOptIdx] = useState(0)
  // "My own" hand-over: not persisted, cleared at price 0 and on currency change.
  const [customMode, setCustomMode] = useState(false)
  const [pick, setPick] = useState<Pick>({})
  // First run: storage `onboarding` unset (schema wipe / clear all data resets it).
  const [onboarding, setOnboarding] = useState(() => readJSON('onboarding', isString, '') === '')
  const [sheet, setSheet] = useState<SheetName>(null)
  const tour = useTourState()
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

  // Pay sheets belong to the Pay route: any route change (tab, back gesture, typed URL) closes them.
  useEffect(() => {
    setSheet(null)
  }, [route.name])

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
      setPicked(next)
      writeJSON('currency', next)
    }
    setInput('')
    setOptIdx(0)
    setPick({})
    setCustomMode(false)
    setSheet(null)
  }

  const close = () => setSheet(null)

  const finishOnboarding = (cashCode: string | null) => {
    if (cashCode) {
      setPicked(cashCode)
      writeJSON('currency', cashCode)
    }
    writeJSON('onboarding', 'done')
    setOnboarding(false)
    navigate('#/pay', { replace: true })
    tour.startMain()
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
      <LowCashBar totalText={money(total(wallet, currency), code)} onOpen={() => navigate('#/wallet/holding')} />
    ) : null

  return (
    <div class="app">
      {route.name === 'pay' ? (
        <PayScreen
          active={sheet === null && !onboarding}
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
          onOpen={(s) => { if (s === 'settings') navigate('#/settings/currency'); else setSheet(s) }}
        />
      ) : (
        <>
          {route.name === 'trips' && <TripsScreen tripId={route.id ?? null} />}
          {route.name === 'wallet' && <WalletScreen segment={route.tab} />}
          {route.name === 'settings' && <SettingsScreen section={route.section ?? null} />}
          {lowBar}
        </>
      )}

      <TabBar route={route} />

      {sheet === 'currency' && (
        <CurrencySheet currencies={ALL_CURRENCIES} current={code} tripCodes={trip?.currencies} onPick={pickCurrency} onClose={close} />
      )}
      {sheet === 'guide' && <GuideSheet currency={currency} onClose={close} />}
      {sheet === 'trips' && <TripPickerSheet onClose={close} />}
      {onboarding && <Onboarding payCode={code} onDone={finishOnboarding} />}
      <TourHost tour={tour} route={route} sheet={sheet} onboarding={onboarding} />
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
