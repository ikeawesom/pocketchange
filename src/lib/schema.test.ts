import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ensureSchema } from './schema.ts'
import { SCHEMA_VERSION } from '../model/types.ts'
import { MemStorage } from './memstorage.testutil.ts'

describe('ensureSchema', () => {
  let mem: MemStorage
  beforeEach(() => {
    mem = new MemStorage()
    ;(globalThis as { localStorage?: unknown }).localStorage = mem
  })
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage
  })
  it('wipes app keys on mismatch, keeps foreign keys, writes the version', () => {
    mem.setItem('pocketchange.home', '"SGD"')
    mem.setItem('pocketchange.wallet.THB', '{}')
    mem.setItem('other.key', 'x')
    expect(ensureSchema()).toBe(true)
    expect(mem.getItem('pocketchange.home')).toBeNull()
    expect(mem.getItem('pocketchange.wallet.THB')).toBeNull()
    expect(mem.getItem('other.key')).toBe('x')
    expect(mem.getItem('pocketchange.schema')).toBe(String(SCHEMA_VERSION))
  })
  it('keeps data when the version matches', () => {
    mem.setItem('pocketchange.schema', String(SCHEMA_VERSION))
    mem.setItem('pocketchange.home', '"SGD"')
    expect(ensureSchema()).toBe(false)
    expect(mem.getItem('pocketchange.home')).toBe('"SGD"')
  })
})
