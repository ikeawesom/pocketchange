import type { ThemeChoice } from '../model/types.ts'
import { readJSON, writeJSON } from './storage.ts'

export const isThemeChoice = (v: unknown): v is ThemeChoice => v === 'system' || v === 'light' || v === 'dark'

/** The app bar's --surface, so the status bar blends into it. */
export const THEME_COLORS = {
  light: '#F6F4EF',
  dark: '#16223A',
} as const

/** The meta theme-color for a choice; `systemDark` only matters for 'system'. */
export function themeColor(choice: ThemeChoice, systemDark: boolean): string {
  const dark = choice === 'dark' || (choice === 'system' && systemDark)
  return dark ? THEME_COLORS.dark : THEME_COLORS.light
}

export function readTheme(): ThemeChoice {
  return readJSON('theme', isThemeChoice, 'system')
}

export function saveTheme(choice: ThemeChoice): void {
  writeJSON('theme', choice)
}

export function applyTheme(choice: ThemeChoice): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = choice
  const systemDark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor(choice, systemDark))
}
