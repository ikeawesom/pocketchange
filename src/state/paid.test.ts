import { describe, expect, it } from 'vitest'
import { applyPaid } from './paid.ts'
import type { Trip, Wallets } from '../model/types.ts'

const trip: Trip = { id: 't1', name: 'Thai', currencies: [], createdAt: 1 }
const ctx = { id: 'p1', now: 1000, today: '2026-12-14', tripId: null, rate: null }
const input = {
  currency: 'THB',
  price: 123500,
  handOver: [{ value: 100000, count: 2 }],
  change: [{ value: 50000, count: 1 }],
  override: false,
}

describe('applyPaid', () => {
  it('updates a tracked wallet, records history and learns the trip currency', () => {
    const wallets: Wallets = { THB: { v: 1, counts: { '100000': 3 } } }
    const r = applyPaid({ wallets, history: [], trips: [trip] }, input, { ...ctx, tripId: 't1' })
    expect(r.wallets.THB.counts).toEqual({ '100000': 1, '50000': 1 })
    expect(r.drift).toBe(false)
    expect(r.history).toHaveLength(1)
    expect(r.history[0]).toMatchObject({ id: 'p1', tripId: 't1', pay: 200000, changeTotal: 50000, rate: null })
    expect(r.trips[0].currencies).toEqual(['THB'])
  })
  it('leaves wallets alone when not tracked', () => {
    const r = applyPaid({ wallets: {}, history: [], trips: [] }, input, ctx)
    expect(r.wallets).toEqual({})
    expect(r.history[0].tripId).toBeNull()
  })
  it('reports drift when the wallet held less than handed over', () => {
    const wallets: Wallets = { THB: { v: 1, counts: { '100000': 1 } } }
    expect(applyPaid({ wallets, history: [], trips: [] }, input, ctx).drift).toBe(true)
  })
  it('trims the note and keeps the rate', () => {
    const rate = { home: 'SGD', perHome: 25, asOf: 5 }
    const r = applyPaid({ wallets: {}, history: [], trips: [] }, { ...input, note: '  lunch ' }, { ...ctx, rate })
    expect(r.history[0].note).toBe('lunch')
    expect(r.history[0].rate).toEqual(rate)
  })
  it('stores Other when no category was picked, and keeps a picked one', () => {
    const none = applyPaid({ wallets: {}, history: [], trips: [] }, input, ctx)
    expect(none.history[0].category).toBe('other')
    const food = applyPaid({ wallets: {}, history: [], trips: [] }, { ...input, category: 'food' as const }, ctx)
    expect(food.history[0].category).toBe('food')
  })
})
