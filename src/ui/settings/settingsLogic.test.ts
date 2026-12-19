import { describe, expect, it } from 'vitest'
import { backupFilename, backupSummaryText, parseSection, ratesValue, themeLabel } from './settingsLogic.ts'

describe('settingsLogic', () => {
  it('parses sections, unknown -> null', () => {
    expect(parseSection('data')).toBe('data')
    expect(parseSection('nope')).toBeNull()
    expect(parseSection(null)).toBeNull()
  })
  it('labels themes', () => {
    expect(themeLabel('system')).toBe('System')
    expect(themeLabel('dark')).toBe('Dark')
  })
  it('rates value', () => {
    const now = 10_000_000
    const cache = { v: 1 as const, base: 'SGD', fetchedAt: now - 2 * 3600_000, providerUpdatedAt: now - 30 * 3600_000, rates: {} }
    expect(ratesValue('SGD', cache, false, now)).toBe('Home SGD · rate updated 2 h ago')
    expect(ratesValue('SGD', cache, true, now)).toBe('Home SGD · manual rate')
    expect(ratesValue('USD', cache, false, now)).toBe('Home USD · no rate yet')
  })
  it('filename and summary', () => {
    const t = new Date(2026, 11, 4, 12).getTime()
    expect(backupFilename(t)).toBe('pocketchange-backup-2026-12-04.json')
    expect(backupSummaryText({ exportedAt: t, trips: 1, payments: 5, currencies: ['THB', 'MYR'] })).toBe(
      'From 2026-12-04: 1 trip, 5 payments, currencies THB, MYR',
    )
  })
})
