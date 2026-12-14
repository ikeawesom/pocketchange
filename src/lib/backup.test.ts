import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildBackup, clearAllData, parseBackup, readAllData, writeAllData } from './backup.ts'
import { SCHEMA_VERSION } from '../model/types.ts'
import type { BackupData, Payment } from '../model/types.ts'
import { MemStorage } from './memstorage.testutil.ts'

const p: Payment = {
  id: 'p1', at: 1_700_000_000_000, tripId: 't1', currency: 'THB', price: 8000, pay: 10000, changeTotal: 2000,
  handOver: [{ value: 10000, count: 1 }], change: [{ value: 2000, count: 1 }], override: false,
  note: 'taxi', rate: { home: 'SGD', perHome: 25, asOf: 1 },
}
const data: BackupData = {
  currency: 'THB', home: 'SGD', theme: 'dark',
  trips: [{ id: 't1', name: 'Thailand Dec 2026', start: '2026-12-01', currencies: ['THB'], createdAt: 1 }],
  activeTrip: 't1', history: [p],
  wallets: { THB: { v: 1, counts: { '10000': 2, '500': 3 }, updatedOn: '2026-12-01' } },
  lowCash: { THB: 100000 }, rateOverrides: { THB: 25.5 },
}

describe('backup', () => {
  let mem: MemStorage
  beforeEach(() => {
    mem = new MemStorage()
    ;(globalThis as { localStorage?: unknown }).localStorage = mem
  })
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage
  })

  it('round-trips through JSON', () => {
    const r = parseBackup(JSON.stringify(buildBackup(data, 99)))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.file).toEqual(buildBackup(data, 99))
    expect(r.summary).toEqual({ exportedAt: 99, trips: 1, payments: 1, currencies: ['THB'] })
  })
  it('round-trips through storage', () => {
    writeAllData(data)
    expect(readAllData()).toEqual(data)
    clearAllData()
    expect(mem.m.size).toBe(0)
  })
  it('writeAllData replaces stale data', () => {
    mem.setItem('pocketchange.wallet.JPY', '{"v":1,"counts":{}}')
    mem.setItem('pocketchange.onboarding', '"done"')
    writeAllData(data)
    expect(mem.getItem('pocketchange.wallet.JPY')).toBeNull()
    expect(mem.getItem('pocketchange.onboarding')).toBeNull()
  })
  it('rejects bad files with plain errors', () => {
    const bad = (t: string) => {
      const r = parseBackup(t)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error).not.toMatch(/\u2014/)
      return r
    }
    bad('not json {')
    bad('[]')
    bad(JSON.stringify({ app: 'other', schema: SCHEMA_VERSION, exportedAt: 1, data }))
    const future = bad(JSON.stringify({ ...buildBackup(data, 1), schema: SCHEMA_VERSION + 1 }))
    expect(future.ok === false && future.error).toMatch(/newer/)
    bad(JSON.stringify({ ...buildBackup(data, 1), data: { ...data, trips: 'x' } }))
    bad(JSON.stringify({ app: 'pocketchange', schema: SCHEMA_VERSION, exportedAt: 1 }))
  })
  it('drops a malformed history entry instead of failing', () => {
    const file = { ...buildBackup(data, 1), data: { ...data, history: [p, { ...p, id: 'bad', price: 'x' }, 7] } }
    const r = parseBackup(JSON.stringify(file))
    expect(r.ok && r.file.data.history.map((h) => h.id)).toEqual(['p1'])
  })
  it('drops unknown currencies and dangling active trip', () => {
    const file = {
      ...buildBackup(data, 1),
      data: {
        ...data, currency: 'XXX', activeTrip: 'gone',
        wallets: { ...data.wallets, XXX: { v: 1, counts: {} } },
        lowCash: { THB: 5, XXX: 9 }, rateOverrides: { THB: 2, XXX: 3 },
        history: [p, { ...p, id: 'q', currency: 'XXX' }],
      },
    }
    const r = parseBackup(JSON.stringify(file))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.file.data.currency).toBeNull()
    expect(r.file.data.activeTrip).toBeNull()
    expect(Object.keys(r.file.data.wallets)).toEqual(['THB'])
    expect(r.file.data.lowCash).toEqual({ THB: 5 })
    expect(r.file.data.rateOverrides).toEqual({ THB: 2 })
    expect(r.file.data.history).toHaveLength(1)
  })
})
