import { describe, expect, test } from 'vitest'
import { pressKey, toMinor } from './keypad.ts'

const type = (keys: string[], minor: number, start = '') =>
  keys.reduce((s, k) => pressKey(s, k, minor), start)

describe('pressKey', () => {
  test('appends digits', () => {
    expect(type(['1', '2', '3'], 2)).toBe('123')
  })
  test('no leading zeros', () => {
    expect(type(['0', '5'], 2)).toBe('5')
    expect(type(['0', '0', '0'], 2)).toBe('0')
  })
  test('"." on empty gives "0."', () => {
    expect(type(['.'], 2)).toBe('0.')
  })
  test('"." ignored when already present', () => {
    expect(type(['1', '.', '.', '5'], 2)).toBe('1.5')
  })
  test('"." ignored for JPY (0 minor units)', () => {
    expect(type(['1', '.', '5'], 0)).toBe('15')
    expect(type(['.'], 0)).toBe('')
  })
  test('THB caps at 2 decimals', () => {
    expect(type(['1', '.', '2', '5', '9'], 2)).toBe('1.25')
  })
  test('0.0 is allowed after the point', () => {
    expect(type(['0', '.', '0', '5'], 2)).toBe('0.05')
  })
  test('caps at 9 integer digits', () => {
    expect(type(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], 0)).toBe('123456789')
    expect(type(['9', '9', '9', '9', '9', '9', '9', '9', '9', '.', '5'], 2)).toBe('999999999.5')
  })
  test('back removes one char, clear empties', () => {
    expect(pressKey('1.5', 'back', 2)).toBe('1.')
    expect(pressKey('', 'back', 2)).toBe('')
    expect(pressKey('123', 'clear', 2)).toBe('')
  })
  test('unknown keys are ignored', () => {
    expect(pressKey('12', 'x', 2)).toBe('12')
  })
})

describe('toMinor', () => {
  test('empty is 0', () => {
    expect(toMinor('', 2)).toBe(0)
  })
  test('JPY has no fraction', () => {
    expect(toMinor('1500', 0)).toBe(1500)
  })
  test('THB pads the fraction', () => {
    expect(toMinor('12', 2)).toBe(1200)
    expect(toMinor('12.', 2)).toBe(1200)
    expect(toMinor('12.5', 2)).toBe(1250)
    expect(toMinor('0.05', 2)).toBe(5)
    expect(toMinor('0.', 2)).toBe(0)
  })
  test('no float error on awkward values', () => {
    expect(toMinor('0.29', 2)).toBe(29)
    expect(toMinor('1.15', 2)).toBe(115)
  })
  test('max 9 integer digits', () => {
    expect(toMinor('999999999.99', 2)).toBe(99999999999)
  })
})
