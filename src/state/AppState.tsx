// Shared app state (implements src/state/contract.ts). One load at start, persist on every mutation.
import { createContext, type ComponentChildren } from 'preact'
import { useCallback, useContext, useMemo, useRef, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../data/index.ts'
import type { Wallet } from '../engine/types.ts'
import { editPayment as editHistory, sanitizeHistory, undoPayment } from '../history/history.ts'
import { clearAllData, parseBackup, writeAllData } from '../lib/backup.ts'
import { newId } from '../lib/id.ts'
import { ensureSchema } from '../lib/schema.ts'
import { isPositiveNumber, isString, readJSON, remove, writeJSON } from '../lib/storage.ts'
import { applyTheme, readTheme, saveTheme } from '../lib/theme.ts'
import type { History, PaymentRate, ThemeChoice, Trip, Wallets } from '../model/types.ts'
import { rateFor } from '../rates/rates.ts'
import { useRates } from '../rates/useRates.ts'
import { createTrip as makeTrip, deleteTrip as dropTrip, isTrips, renameTrip } from '../trips/trips.ts'
import { ConfirmBadge, type BadgeTone } from '../ui/ConfirmBadge.tsx'
import { isoDay, sanitizeWallet } from '../wallet/wallet.ts'
import type { AppStateValue, PaidInput } from './contract.ts'
import { applyPaid } from './paid.ts'

const DEFAULT_HOME = 'SGD'
const known = (code: string) => ALL_CURRENCIES.some((c) => c.code === code)
const anyValue = (_v: unknown): _v is unknown => true
const isStringOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string'

interface Data {
  home: string
  wallets: Wallets
  lowCash: Record<string, number>
  trips: Trip[]
  activeTrip: string | null
  history: History
  theme: ThemeChoice
}

function load(): Data {
  ensureSchema()
  const homeSaved = readJSON('home', isString, DEFAULT_HOME)
  const wallets: Wallets = {}
  const lowCash: Record<string, number> = {}
  for (const c of ALL_CURRENCIES) {
    const w = sanitizeWallet(readJSON('wallet.' + c.code, anyValue, null), c)
    if (w) wallets[c.code] = w
    const low = readJSON('lowCash.' + c.code, isPositiveNumber, 0)
    if (Number.isInteger(low) && low > 0) lowCash[c.code] = low
  }
  const trips = readJSON<Trip[]>('trips', isTrips, [])
  const savedTrip = readJSON<string | null>('activeTrip', isStringOrNull, null)
  return {
    home: known(homeSaved) ? homeSaved : DEFAULT_HOME,
    wallets,
    lowCash,
    trips,
    activeTrip: savedTrip !== null && trips.some((t) => t.id === savedTrip) ? savedTrip : null,
    history: sanitizeHistory(readJSON('history', anyValue, [])),
    theme: readTheme(),
  }
}

/** Extra (beyond the contract): the live rates hook state, shared so every screen sees the same cache. */
export type AppRates = ReturnType<typeof useRates>
type Ctx = AppStateValue & { rates: AppRates }

const AppContext = createContext<Ctx | null>(null)

export function useAppState(): AppStateValue {
  const v = useContext(AppContext)
  if (!v) throw new Error('useAppState outside AppStateProvider')
  return v
}

export function useAppRates(): AppRates {
  const v = useContext(AppContext)
  if (!v) throw new Error('useAppRates outside AppStateProvider')
  return v.rates
}

/** Outer shell: bumping `epoch` remounts everything below, which reloads state and the onboarding check. */
/** Toast state lives here so a message fired just before a reload (backup restore) survives the remount. */
export function AppStateProvider({ children }: { children: ComponentChildren }) {
  const [epoch, setEpoch] = useState(0)
  const [toastMsg, setToastMsg] = useState<{ id: number; message: string; tone: BadgeTone } | null>(null)
  const showToast = useCallback((message: string, tone: BadgeTone = 'ok') => setToastMsg({ id: Date.now(), message, tone }), [])
  return (
    <>
      <Inner key={epoch} reload={() => setEpoch((n) => n + 1)} showToast={showToast}>
        {children}
      </Inner>
      {toastMsg && <ConfirmBadge id={toastMsg.id} message={toastMsg.message} tone={toastMsg.tone} onDismiss={() => setToastMsg(null)} />}
    </>
  )
}

function Inner({ children, reload, showToast }: { children: ComponentChildren; reload: () => void; showToast: (message: string, tone?: BadgeTone) => void }) {
  const [data, setData] = useState<Data>(load)
  const ref = useRef(data)
  const rates = useRates(data.home)

  const commit = useCallback((patch: Partial<Data>) => {
    ref.current = { ...ref.current, ...patch }
    setData(ref.current)
  }, [])

  const value = useMemo<Ctx>(() => {
    const setWallet = (code: string, w: Wallet | null) => {
      const wallets = { ...ref.current.wallets }
      if (w) {
        wallets[code] = w
        writeJSON('wallet.' + code, w)
      } else {
        delete wallets[code]
        remove('wallet.' + code)
      }
      commit({ wallets })
    }
    const persistTrips = (trips: Trip[]) => writeJSON('trips', trips)
    const setActiveTrip = (id: string | null) => {
      if (id === null) remove('activeTrip')
      else writeJSON('activeTrip', id)
      commit({ activeTrip: id })
    }

    return {
      rates,
      home: data.home,
      setHome(code) {
        writeJSON('home', code)
        commit({ home: code })
      },
      wallets: data.wallets,
      setWallet,
      lowCash: data.lowCash,
      setLowCash(code, minor) {
        const lowCash = { ...ref.current.lowCash }
        if (Number.isInteger(minor) && minor > 0) {
          lowCash[code] = minor
          writeJSON('lowCash.' + code, minor)
        } else {
          delete lowCash[code]
          remove('lowCash.' + code)
        }
        commit({ lowCash })
      },
      trips: data.trips,
      activeTrip: data.activeTrip,
      setActiveTrip,
      createTrip(input) {
        const id = newId()
        const trips = makeTrip(ref.current.trips, input, Date.now(), id)
        persistTrips(trips)
        writeJSON('activeTrip', id)
        commit({ trips, activeTrip: id })
        return id
      },
      updateTrip(id, patch) {
        const trips = renameTrip(ref.current.trips, id, patch)
        persistTrips(trips)
        commit({ trips })
      },
      deleteTrip(id) {
        const r = dropTrip(ref.current.trips, ref.current.history, id)
        persistTrips(r.trips)
        writeJSON('history', r.history)
        const patch: Partial<Data> = { trips: r.trips, history: r.history }
        if (ref.current.activeTrip === id) {
          remove('activeTrip')
          patch.activeTrip = null
        }
        commit(patch)
      },
      history: data.history,
      recordPaid(input: PaidInput) {
        const cur = ref.current
        const id = newId()
        const now = Date.now()
        const r = rateFor(input.currency, cur.home, rates.cache, rates.overrides)
        const rate: PaymentRate | null =
          r.source === 'none'
            ? null
            : {
                home: cur.home,
                perHome: r.rate,
                asOf: r.source === 'live' && rates.cache ? rates.cache.fetchedAt : now,
              }
        const out = applyPaid(
          { wallets: cur.wallets, history: cur.history, trips: cur.trips },
          input,
          { id, now, today: isoDay(new Date(now)), tripId: cur.activeTrip, rate },
        )
        if (out.wallets !== cur.wallets && out.wallets[input.currency]) {
          writeJSON('wallet.' + input.currency, out.wallets[input.currency])
        }
        writeJSON('history', out.history)
        if (out.trips !== cur.trips) persistTrips(out.trips)
        commit({ wallets: out.wallets, history: out.history, trips: out.trips })
        return { drift: out.drift, id }
      },
      undoPaid(id) {
        const cur = ref.current
        const r = undoPayment(cur.history, cur.wallets, id, isoDay(new Date()))
        if (!r) return null
        const code = cur.history.find((h) => h.id === id)!.currency
        // Only a tracked wallet is written back (undoPayment builds one regardless).
        const wallets = cur.wallets[code] ? r.wallets : cur.wallets
        if (wallets !== cur.wallets) writeJSON('wallet.' + code, wallets[code])
        writeJSON('history', r.history)
        commit({ wallets, history: r.history })
        return { drift: wallets === cur.wallets ? false : r.drift }
      },
      editPayment(id, patch) {
        const next = editHistory(ref.current.history, id, patch)
        if (!next) return false
        writeJSON('history', next)
        commit({ history: next })
        return true
      },
      theme: data.theme,
      setTheme(choice) {
        saveTheme(choice)
        applyTheme(choice)
        commit({ theme: choice })
      },
      replaceAll(dataJson) {
        const p = parseBackup(dataJson)
        if (!p.ok) return p
        writeAllData(p.file.data)
        applyTheme(readTheme())
        reload()
        return { ok: true }
      },
      clearAll() {
        clearAllData()
        applyTheme('system')
        reload()
      },
      toast(message, tone) {
        showToast(message, tone)
      },
    }
  }, [data, rates, commit, reload, showToast])

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  )
}
