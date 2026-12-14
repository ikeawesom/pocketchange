// Pure helpers for the Settings tab.
import type { BackupSummary, ThemeChoice } from '../../model/types.ts'
import { ageLabel, type RatesCache } from '../../rates/rates.ts'

export type SettingsSection = 'currency' | 'appearance' | 'data'

export function parseSection(s: string | null): SettingsSection | null {
  return s === 'currency' || s === 'appearance' || s === 'data' ? s : null
}

export function themeLabel(t: ThemeChoice): string {
  return t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'System'
}

/** Root card value: "Home SGD · rate updated 2 h ago" or "Home SGD · manual rate". */
export function ratesValue(home: string, cache: RatesCache | null, hasManual: boolean, now: number): string {
  if (hasManual) return `Home ${home} · manual rate`
  if (cache && cache.base === home) return `Home ${home} · rate updated ${ageLabel(now - cache.providerUpdatedAt)}`
  return `Home ${home} · no rate yet`
}

export function backupFilename(now: number): string {
  const d = new Date(now)
  const p = (n: number) => String(n).padStart(2, '0')
  return `pocketchange-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`
}

/** "From 2026-12-14: 2 trips, 5 payments, currencies THB, MYR" */
export function backupSummaryText(s: BackupSummary): string {
  const d = new Date(s.exportedAt)
  const p = (n: number) => String(n).padStart(2, '0')
  const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  const n = (k: number, w: string) => `${k} ${w}${k === 1 ? '' : 's'}`
  const cur = s.currencies.length ? s.currencies.join(', ') : 'none'
  return `From ${day}: ${n(s.trips, 'trip')}, ${n(s.payments, 'payment')}, currencies ${cur}`
}
