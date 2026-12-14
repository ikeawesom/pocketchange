// Settings tab: root category cards -> one sub-page each (swe-design settings-screen format).
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import { formatRate, parseRate } from '../../lib/format.ts'
import { buildBackup, parseBackup, readAllData } from '../../lib/backup.ts'
import { isString, readJSON } from '../../lib/storage.ts'
import type { BackupSummary, ThemeChoice } from '../../model/types.ts'
import { ageLabel, ATTRIBUTION_URL, rateFor } from '../../rates/rates.ts'
import { useAppRates, useAppState } from '../../state/AppState.tsx'
import {
  backupFilename,
  backupSummaryText,
  parseSection,
  ratesValue,
  themeLabel,
  type SettingsSection,
} from './settingsLogic.ts'
import './SettingsScreen.css'

const Svg = ({ children }: { children: ComponentChildren }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)
const Chevron = () => (
  <span class="set-chev">
    <Svg>
      <path d="m9 6 6 6-6 6" />
    </Svg>
  </span>
)
const BackIcon = () => (
  <Svg>
    <path d="m15 6-6 6 6 6" />
  </Svg>
)
const IconCoins = () => (
  <Svg>
    <circle cx="9" cy="9" r="5" />
    <path d="M15 8.5A5 5 0 1 1 9.5 15" />
  </Svg>
)
const IconSun = () => (
  <Svg>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
  </Svg>
)
const IconShield = () => (
  <Svg>
    <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
  </Svg>
)

function readCurrentCode(home: string): string {
  const saved = readJSON('currency', isString, '')
  if (ALL_CURRENCIES.some((c) => c.code === saved)) return saved
  return (ALL_CURRENCIES.find((c) => c.code !== home) ?? ALL_CURRENCIES[0]).code
}

function goRoot() {
  window.location.hash = '#/settings'
}

function Page({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <main class="main set-page">
      <header class="set-bar">
        <button type="button" class="set-back" aria-label="Back" onClick={goRoot}>
          <BackIcon />
        </button>
        <h1>{title}</h1>
      </header>
      <div class="set-stack">{children}</div>
    </main>
  )
}

function CurrencyPage() {
  const app = useAppState()
  const rates = useAppRates()
  const code = readCurrentCode(app.home)
  const cur = ALL_CURRENCIES.find((c) => c.code === code)!
  const same = code === app.home
  const r = rateFor(code, app.home, rates.cache, rates.overrides)
  const [manual, setManual] = useState(r.source === 'manual' ? formatRate(r.rate) : '')
  const manualRate = parseRate(manual)
  const manualBad = manual.trim() !== '' && manualRate === null

  let status = 'No rate yet'
  if (r.source === 'manual') status = 'Manual rate'
  else if (rates.cache && rates.cache.base === app.home) status = `Updated ${ageLabel(Date.now() - rates.cache.providerUpdatedAt)}`

  return (
    <Page title="Currency & rates">
      <label class="field">
        <span class="field-label">Home currency</span>
        <select class="select" value={app.home} onChange={(e) => app.setHome((e.currentTarget as HTMLSelectElement).value)}>
          {ALL_CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} - {c.name}
            </option>
          ))}
        </select>
      </label>

      <button type="button" class="set-link" disabled={rates.refreshing} onClick={rates.refresh}>
        <span>{rates.refreshing ? 'Refreshing...' : 'Refresh rates'}</span>
        <span class="set-link-status">{status}</span>
      </button>
      {rates.error && <p class="field-error">{rates.error}</p>}

      {same ? (
        <p class="set-caption">{code} is your home currency, so there is nothing to convert.</p>
      ) : (
        <>
          <label class="field">
            <span class="field-label">
              <span class="set-caption">
                Manual rate for {cur.code}: 1 {app.home} = ? {cur.code}
              </span>
            </span>
            <input
              class="search"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 26.1"
              value={manual}
              aria-invalid={manualBad}
              onInput={(e) => setManual((e.currentTarget as HTMLInputElement).value)}
            />
          </label>
          {manualBad && <p class="field-error">Enter a number above 0</p>}
          <button
            type="button"
            class="btn btn-primary btn-block"
            disabled={manualRate === null}
            onClick={() => manualRate !== null && rates.setOverride(code, manualRate)}
          >
            Save rate
          </button>
          <button
            type="button"
            class="set-link"
            disabled={r.source !== 'manual'}
            onClick={() => {
              rates.setOverride(code, null)
              setManual('')
            }}
          >
            <span>Use live rate</span>
          </button>
        </>
      )}
      <p class="set-caption set-attr">
        <a href={ATTRIBUTION_URL} target="_blank" rel="noopener">
          Rates by Exchange Rate API
        </a>
      </p>
    </Page>
  )
}

function AppearancePage() {
  const app = useAppState()
  const tour = (detail: 'replay' | 'reset') => window.dispatchEvent(new CustomEvent('pc:tour', { detail }))
  const opts: ThemeChoice[] = ['system', 'light', 'dark']
  return (
    <Page title="Appearance">
      <div class="set-seg" role="group" aria-label="Theme">
        {opts.map((o) => (
          <button key={o} type="button" aria-pressed={app.theme === o} onClick={() => app.setTheme(o)}>
            {themeLabel(o)}
          </button>
        ))}
      </div>
      <button type="button" class="set-link" onClick={() => tour('replay')} data-tour="settings-replay">
        <span>Replay tour</span>
        <Chevron />
      </button>
      <button type="button" class="set-link" onClick={() => tour('reset')}>
        <span>Reset tips</span>
        <Chevron />
      </button>
    </Page>
  )
}

function DataPage() {
  const app = useAppState()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ text: string; summary: BackupSummary } | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const clearRowRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)

  useEffect(() => {
    if (confirmClear) panelRef.current?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      clearRowRef.current?.focus()
    }
  }, [confirmClear])

  const exportBackup = () => {
    const now = Date.now()
    const json = JSON.stringify(buildBackup(readAllData(), now), null, 2)
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = backupFilename(now)
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const onFile = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setPending(null)
    setImportError(null)
    // A full backup (2,000 payments) is well under 2 MB; refuse anything far larger before reading it.
    if (file.size > 5 * 1024 * 1024) {
      setImportError('That file is too large to be a PocketChange backup.')
      return
    }
    let text: string
    try {
      text = await file.text()
    } catch {
      setImportError('That file could not be read.')
      return
    }
    const p = parseBackup(text)
    if (p.ok) setPending({ text, summary: p.summary })
    else setImportError(p.error)
  }

  const doImport = () => {
    if (!pending) return
    const r = app.replaceAll(pending.text)
    if (!r.ok) {
      setImportError(r.error)
      setPending(null)
    }
  }

  return (
    <Page title="Data and privacy">
      <p class="set-caption">Everything stays on this device. No account, no tracking. The only network request is for exchange rates.</p>

      <button type="button" class="set-link" onClick={exportBackup}>
        <span>Export backup</span>
        <Chevron />
      </button>
      <button type="button" class="set-link" onClick={() => fileRef.current?.click()}>
        <span>Import backup</span>
        <Chevron />
      </button>
      <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onFile} />
      {importError && (
        <p class="field-error" role="alert">
          {importError}
        </p>
      )}
      {pending && (
        <div class="set-confirm" role="alertdialog" aria-label="Confirm import">
          <p class="set-caption">{backupSummaryText(pending.summary)}</p>
          <p>Replace everything on this phone?</p>
          <button type="button" class="btn btn-danger-solid" onClick={doImport}>
            Replace everything
          </button>
          <button type="button" class="btn" onClick={() => setPending(null)}>
            Cancel
          </button>
        </div>
      )}

      {confirmClear ? (
        <div class="set-confirm" role="alertdialog" aria-label="Confirm clear all data" tabIndex={-1} ref={panelRef}>
          <p>Delete everything? Trips, payments, wallets and settings are erased from this phone.</p>
          <button type="button" class="btn btn-danger-solid" onClick={() => app.clearAll()}>
            Delete everything
          </button>
          <button
            type="button"
            class="btn"
            onClick={() => {
              returnFocus.current = true
              setConfirmClear(false)
            }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" class="set-link set-link-danger" ref={clearRowRef} onClick={() => setConfirmClear(true)}>
          <span>Clear all data</span>
        </button>
      )}
    </Page>
  )
}

interface CardProps {
  id: SettingsSection
  title: string
  value: string
  icon: ComponentChildren
  tour?: string
}

function Card({ id, title, value, icon, tour }: CardProps) {
  return (
    <button
      type="button"
      class="set-card"
      aria-describedby={`set-val-${id}`}
      data-tour={tour}
      onClick={() => {
        window.location.hash = `#/settings/${id}`
      }}
    >
      <span class="set-tile">{icon}</span>
      <span class="set-card-text">
        <span class="set-card-title">{title}</span>
        <span class="set-card-value" id={`set-val-${id}`}>
          {value}
        </span>
      </span>
      <Chevron />
    </button>
  )
}

function Root() {
  const app = useAppState()
  const rates = useAppRates()
  const code = readCurrentCode(app.home)
  const hasManual = code !== app.home && rateFor(code, app.home, rates.cache, rates.overrides).source === 'manual'
  return (
    <main class="main set-root">
      <header class="set-bar">
        <h1>Settings</h1>
      </header>
      <div class="set-stack">
        <Card id="currency" title="Currency & rates" value={ratesValue(app.home, rates.cache, hasManual, Date.now())} icon={<IconCoins />} />
        <Card id="appearance" title="Appearance" value={themeLabel(app.theme)} icon={<IconSun />} tour="settings-appearance" />
        <Card id="data" title="Data and privacy" value="Stored on this device" icon={<IconShield />} />
      </div>
    </main>
  )
}

export function SettingsScreen({ section }: { section: string | null }) {
  switch (parseSection(section)) {
    case 'currency':
      return <CurrencyPage />
    case 'appearance':
      return <AppearancePage />
    case 'data':
      return <DataPage />
    default:
      return <Root />
  }
}
