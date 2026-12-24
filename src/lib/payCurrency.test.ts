import { beforeEach, describe, expect, it } from 'vitest'
import { MemStorage } from './memstorage.testutil.ts'
import { payCurrency, tripHintCode } from './payCurrency.ts'
import { writeJSON } from './storage.ts'

beforeEach(() => {
  ;(globalThis as { localStorage?: unknown }).localStorage = new MemStorage()
})

describe('payCurrency', () => {
  it('uses the saved pay currency when it is known', () => {
    writeJSON('currency', 'JPY')
    expect(payCurrency('SGD')).toBe('JPY')
  })
  it('falls back to home when nothing is saved', () => {
    expect(payCurrency('SGD')).toBe('SGD')
    expect(payCurrency('EUR')).toBe('EUR')
  })
  it('falls back to home when the saved code is unknown', () => {
    writeJSON('currency', 'XXX')
    expect(payCurrency('SGD')).toBe('SGD')
  })
})

describe('tripHintCode', () => {
  it('uses the pay currency abroad, else an example that is not home', () => {
    expect(tripHintCode('JPY', 'SGD')).toBe('JPY')
    expect(tripHintCode('SGD', 'SGD')).toBe('THB')
    expect(tripHintCode('THB', 'THB')).toBe('JPY')
  })
})
