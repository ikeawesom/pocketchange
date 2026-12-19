import { describe, expect, it } from 'vitest'
import { editPayment, filterHistory, groupByDay, isHistory, moveToDay, recordPayment, sanitizeHistory, undoPayment } from './history.ts'
import { HISTORY_CAP, NOTE_MAX } from '../model/types.ts'
import type { Payment } from '../model/types.ts'

function pay(id: string, over: Partial<Payment> = {}): Payment {
  return {
    id, at: 1_700_000_000_000, tripId: null, currency: 'THB', price: 8000, pay: 10000, changeTotal: 2000,
    handOver: [{ value: 10000, count: 1 }], change: [{ value: 2000, count: 1 }],
    override: false, rate: null, ...over,
  }
}

describe('recordPayment', () => {
  it('prepends and normalises the note', () => {
    const h = recordPayment([pay('a')], pay('b', { note: '  taxi  ' }))
    expect(h.map((p) => p.id)).toEqual(['b', 'a'])
    expect(h[0].note).toBe('taxi')
    expect('note' in recordPayment([], pay('c', { note: '   ' }))[0]).toBe(false)
    expect(recordPayment([], pay('d', { note: 'x'.repeat(100) }))[0].note).toHaveLength(NOTE_MAX)
  })
  it('caps at 2000, dropping the oldest', () => {
    let h = [] as Payment[]
    for (let i = 0; i < HISTORY_CAP + 5; i++) h = recordPayment(h, pay('p' + i))
    expect(h).toHaveLength(2000)
    expect(h[0].id).toBe('p2004')
    expect(h[1999].id).toBe('p5')
  })
})

describe('undoPayment', () => {
  it('restores the wallet exactly and stamps updatedOn', () => {
    const before = { v: 1 as const, counts: { '10000': 1, '500': 2 }, updatedOn: '2026-01-01' }
    // paid: hand over 10000, got back 2000 -> wallet after
    const after = { v: 1 as const, counts: { '500': 2, '2000': 1 }, updatedOn: '2026-01-02' }
    const r = undoPayment([pay('a')], { THB: after }, 'a', '2026-01-03')!
    expect(r.history).toEqual([])
    expect(r.drift).toBe(false)
    expect(r.wallets.THB.counts).toEqual(before.counts)
    expect(r.wallets.THB.updatedOn).toBe('2026-01-03')
  })
  it('flags drift when the change is no longer in the wallet', () => {
    const r = undoPayment([pay('a')], { THB: { v: 1, counts: { '500': 1 } } }, 'a', '2026-01-03')!
    expect(r.drift).toBe(true)
    expect(r.wallets.THB.counts['2000']).toBeUndefined()
    expect(r.wallets.THB.counts['10000']).toBe(1)
  })
  it('works with no wallet for that currency, and null for unknown id', () => {
    expect(undoPayment([pay('a')], {}, 'a', '2026-01-03')!.wallets.THB.counts['10000']).toBe(1)
    expect(undoPayment([pay('a')], {}, 'zzz', '2026-01-03')).toBeNull()
  })
})

describe('filter and group', () => {
  const h = [pay('a', { tripId: 't1' }), pay('b'), pay('c', { tripId: 't2' })]
  it('filters', () => {
    expect(filterHistory(h, { kind: 'all' })).toHaveLength(3)
    expect(filterHistory(h, { kind: 'none' }).map((p) => p.id)).toEqual(['b'])
    expect(filterHistory(h, { kind: 'trip', id: 't2' }).map((p) => p.id)).toEqual(['c'])
  })
  it('groups by day with a timezone offset', () => {
    const base = Date.UTC(2026, 0, 1, 23, 0) // 23:00 UTC
    const hh = [pay('a', { at: base + 3600_000 }), pay('b', { at: base }), pay('c', { at: base - 86_400_000 })]
    expect(groupByDay(hh, 0).map((g) => [g.day, g.items.length])).toEqual([['2026-01-02', 1], ['2026-01-01', 1], ['2025-12-31', 1]])
    expect(groupByDay(hh, 480).map((g) => [g.day, g.items.length])).toEqual([['2026-01-02', 2], ['2026-01-01', 1]])
  })
})

describe('guards', () => {
  it('drops malformed entries without failing the list', () => {
    const bad = { ...pay('x'), price: 1.5 }
    const list = [pay('a'), bad, 'junk', null, { ...pay('y'), handOver: [{ value: 5 }] }, pay('b')]
    expect(sanitizeHistory(list).map((p) => p.id)).toEqual(['a', 'b'])
    expect(isHistory(list)).toBe(false)
    expect(isHistory([pay('a')])).toBe(true)
    expect(sanitizeHistory('nope')).toEqual([])
  })
})

describe('category and editPayment', () => {
  it('accepts known categories and old entries without one, rejects unknown', () => {
    expect(isHistory([pay('a'), pay('b', { category: 'food' })])).toBe(true)
    expect(sanitizeHistory([pay('a', { category: 'bogus' as never })])).toEqual([])
  })
  it('edits note and category without touching money', () => {
    const h = [pay('a', { note: 'taxi', category: 'transport' })]
    const e = editPayment(h, 'a', { note: '  dinner ', category: 'food' })!
    expect(e[0]).toMatchObject({ note: 'dinner', category: 'food', price: 8000, pay: 10000 })
    const cleared = editPayment(e, 'a', { note: '', category: null })!
    expect('note' in cleared[0]).toBe(false)
    expect('category' in cleared[0]).toBe(false)
    expect(h[0].note).toBe('taxi')
  })
  it('moves the day keeping the local time and re-sorts newest first', () => {
    const base = new Date(2026, 11, 10, 14, 30).getTime()
    const h = [pay('new', { at: base }), pay('old', { at: base - 86_400_000 * 3 })]
    const e = editPayment(h, 'old', { day: '2026-12-12' })!
    expect(e.map((p) => p.id)).toEqual(['old', 'new'])
    const d = new Date(e[0].at)
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2026, 11, 12, 14, 30])
  })
  it('returns null for unknown id or invalid day', () => {
    expect(editPayment([pay('a')], 'zz', { note: 'x' })).toBeNull()
    expect(editPayment([pay('a')], 'a', { day: '2026-02-30' })).toBeNull()
    expect(moveToDay(0, 'nope')).toBeNull()
  })
})
