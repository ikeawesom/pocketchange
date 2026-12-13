import { describe, expect, test } from 'vitest'
import { formatRate, parseRate, rateText } from './format.ts'

describe('formatRate', () => {
  test('4 significant figures', () => {
    expect(formatRate(26.1)).toBe('26.1')
    expect(formatRate(26.12345)).toBe('26.12')
    expect(formatRate(0.0065432)).toBe('0.006543')
    expect(formatRate(1.5)).toBe('1.5')
    expect(formatRate(123.456)).toBe('123.5')
    expect(formatRate(1234.56)).toBe('1235')
    expect(formatRate(1235000)).toBe('1235000')
    expect(formatRate(1)).toBe('1')
  })
  test('no exponent for tiny rates', () => {
    expect(formatRate(0.00000123)).toBe('0.00000123')
  })
  test('invalid -> empty', () => {
    expect(formatRate(NaN)).toBe('')
    expect(formatRate(0)).toBe('')
    expect(formatRate(-2)).toBe('')
  })
})

describe('rateText', () => {
  test('pill text', () => {
    expect(rateText('SGD', 'THB', 26.1)).toBe('1 SGD = 26.1 THB')
  })
})

describe('parseRate', () => {
  test('accepts positive decimals', () => {
    expect(parseRate('26')).toBe(26)
    expect(parseRate(' 26.15 ')).toBe(26.15)
    expect(parseRate('.5')).toBe(0.5)
  })
  test('rejects the rest', () => {
    for (const s of ['', '0', '0.0', '-1', 'abc', '1e3', '1,5', '1.2.3', 'Infinity']) {
      expect(parseRate(s)).toBeNull()
    }
  })
})
