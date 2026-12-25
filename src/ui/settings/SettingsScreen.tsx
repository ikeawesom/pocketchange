// Settings tab: root category cards -> one sub-page each (swe-design settings-screen format).
import type { ComponentChildren } from 'preact'
import { useRef, useState } from 'preact/hooks'
import { ALL_CURRENCIES } from '../../data/index.ts'
import { formatRate, parseRate, rateText } from '../../lib/format.ts'
import { buildBackup, parseBackup, readAllData } from '../../lib/backup.ts'
import { payCurrency } from '../../lib/payCurrency.ts'
import type { BackupSummary, ThemeChoice } from '../../model/types.ts'
import { ageLabel, ATTRIBUTION_URL, rateFor } from '../../rates/rates.ts'
import { navigate } from '../../lib/router.ts'
import { AppBar } from '../AppBar.tsx'
import { ConfirmDialog } from '../ConfirmDialog.tsx'
import { FieldError } from '../FieldError.tsx'
import { Screen } from '../Screen.tsx'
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
const IconRefresh = ({ spin }: { spin: boolean }) => (
  <span class={spin ? 'set-refresh-icon is-spinning' : 'set-refresh-icon'}>
    <Svg>
      <path d="M20 11a8 8 0 1 0-2 6" />
      <path d="M20 4v7h-7" />
    </Svg>
  </span>
)
const IconShield = () => (
  <Svg>
    <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
  </Svg>
)

function goRoot() {
  navigate('#/settings')
}

function Page({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <Screen class="set-page" bar={<AppBar title={title} onBack={goRoot} />}>
      <div class="set-stack">{children}</div>
    </Screen>
  )
}

function CurrencyPage() {
  const app = useAppState()
  const rates = useAppRates()
  const code = payCurrency(app.home)
  const cur = ALL_CURRENCIES.find((c) => c.code === code)!
  const same = code === app.home
  const r = rateFor(code, app.home, rates.cache, rates.overrides)
  const [manual, setManual] = useState(r.source === 'manual' ? formatRate(r.rate) : '')
  const manualRate = parseRate(manual)
  const manualBad = manual.trim() !== '' && manualRate === null

  const cached = rates.cache && rates.cache.base === app.home ? rates.cache : null
  const updated = cached ? `Updated ${ageLabel(Date.now() - cached.fetchedAt)}` : 'Not downloaded yet'

  return (
    <Page title="Currency & rates">
      <label class="field">
        <span class="field-label">Home currency</span>
        <select class="input" value={app.home} onChange={(e) => app.setHome((e.currentTarget as HTMLSelectElement).value)}>
          {ALL_CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} - {c.name}
            </option>
          ))}
        </select>
      </label>

      <div class="set-rate">
        <div class="set-rate-head">
          <span class="set-rate-line">
            {same ? `Rates for ${app.home}` : r.source === 'none' ? `No ${code} rate yet` : rateText(app.home, code, r.rate)}
          </span>
          {!same && <span class="set-rate-pill">{r.source === 'manual' ? 'Manual' : r.source === 'live' ? 'Live' : 'No rate'}</span>}
        </div>
        <span class="set-rate-status">{r.source === 'manual' && cached ? `Live rates ${updated.toLowerCase()}` : updated}</span>
        <button type="button" class="btn set-rate-refresh" disabled={rates.refreshing} onClick={rates.refresh}>
          <IconRefresh spin={rates.refreshing} />
          {rates.refreshing ? 'Refreshing...' : 'Refresh rates'}
        </button>
      </div>
      {rates.error && <FieldError>{rates.error}</FieldError>}

      {same ? (
        <p class="fineprint">{code} is your home currency, so there is nothing to convert.</p>
      ) : (
        <>
          <label class="field">
            <span class="field-label">
              <span class="fineprint">
                Manual rate for {cur.code}: 1 {app.home} = ? {cur.code}
              </span>
            </span>
            <input
              class="input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 26.1"
              value={manual}
              aria-invalid={manualBad ? 'true' : undefined}
              onInput={(e) => setManual((e.currentTarget as HTMLInputElement).value)}
            />
          </label>
          {manualBad && <FieldError>Enter a number above 0</FieldError>}
          <div class="actions">
            <button
              type="button"
              class="btn btn-primary"
              disabled={manualRate === null}
              onClick={() => {
                if (manualRate === null) return
                rates.setOverride(code, manualRate)
                app.toast('Rate saved')
              }}
            >
              Save rate
            </button>
          </div>
          {r.source === 'manual' && (
            <>
              <button
                type="button"
                class="btn"
                onClick={() => {
                  const hasLive = rateFor(code, app.home, rates.cache, {}).source === 'live'
                  rates.setOverride(code, null)
                  setManual('')
                  app.toast(hasLive ? 'Using the live rate' : 'Manual rate removed')
                }}
              >
                Switch back to live rate
              </button>
              <p class="fineprint">Your manual rate is used until you switch back.</p>
            </>
          )}
        </>
      )}
      <p class="fineprint">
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
      <div class="seg" role="group" aria-label="Theme">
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
    app.toast('Backup saved')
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
    setPending(null)
    if (!r.ok) {
      setImportError(r.error)
      return
    }
    app.toast('Backup restored')
  }

  return (
    <>
    <Page title="Data and privacy">
      <p class="fineprint">Your wallet, trips and payments stay on this device. No account, no ads. Online, the app fetches exchange rates and counts one anonymous visit each time it opens, without cookies.</p>

      <button type="button" class="set-link" onClick={exportBackup}>
        <span>Export backup</span>
        <Chevron />
      </button>
      <button type="button" class="set-link" onClick={() => fileRef.current?.click()}>
        <span>Import backup</span>
        <Chevron />
      </button>
      <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onFile} />
      {importError && <FieldError>{importError}</FieldError>}
      <button type="button" class="set-link set-link-danger" onClick={() => setConfirmClear(true)}>
        <span>Clear all data</span>
      </button>
      <p class="fineprint">Version {__BUILD__}</p>
    </Page>
    {pending && (
      <ConfirmDialog
        id="set-import"
        title="Replace everything on this phone?"
        body={backupSummaryText(pending.summary)}
        confirmLabel="Replace"
        onConfirm={doImport}
        onCancel={() => setPending(null)}
      />
    )}
    {confirmClear && (
      <ConfirmDialog
        id="set-clear"
        title="Delete everything?"
        body="Trips, payments, wallets and settings are erased from this phone."
        confirmLabel="Delete all"
        onConfirm={() => app.clearAll()}
        onCancel={() => setConfirmClear(false)}
      />
    )}
    </>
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
        navigate(`#/settings/${id}`)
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
  const code = payCurrency(app.home)
  const hasManual = code !== app.home && rateFor(code, app.home, rates.cache, rates.overrides).source === 'manual'
  return (
    <Screen class="set-root" bar={<AppBar title="Settings" />}>
      <div class="set-stack">
        <Card id="currency" title="Currency & rates" value={ratesValue(app.home, rates.cache, hasManual, Date.now())} icon={<IconCoins />} />
        <Card id="appearance" title="Appearance" value={themeLabel(app.theme)} icon={<IconSun />} tour="settings-appearance" />
        <Card id="data" title="Data and privacy" value="Stored on this device" icon={<IconShield />} />
      </div>
    </Screen>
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
