import { describe, expect, it } from 'vitest'
import { THEME_COLORS, isThemeChoice, readTheme, themeColor } from './theme.ts'

describe('theme', () => {
  it('validates choices', () => {
    expect(isThemeChoice('system')).toBe(true)
    expect(isThemeChoice('dark')).toBe(true)
    expect(isThemeChoice('blue')).toBe(false)
    expect(isThemeChoice(null)).toBe(false)
  })
  it('picks the meta colour', () => {
    expect(themeColor('light', true)).toBe(THEME_COLORS.light)
    expect(themeColor('dark', false)).toBe(THEME_COLORS.dark)
    expect(themeColor('system', true)).toBe(THEME_COLORS.dark)
    expect(themeColor('system', false)).toBe(THEME_COLORS.light)
  })
  it('defaults to system with no storage', () => {
    expect(readTheme()).toBe('system')
  })
})
