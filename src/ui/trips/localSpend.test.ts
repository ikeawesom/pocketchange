import { describe, expect, it } from 'vitest'
import type { Payment } from '../../model/types.ts'
import { localSpend } from './localSpend.ts'

const p = (currency: string, price: number): Payment =>
  ({ id: `${currency}${price}`, at: 0, tripId: 't', currency, price, pay: price, changeTotal: 0, handOver: [], change: [], override: false, rate: null }) as Payment

describe('localSpend', () => {
  it('is empty for no payments', () => expect(localSpend([])).toEqual([]))
  it('sums per currency, most payments first, unrated included', () => {
    expect(localSpend([p('THB', 1000), p('JPY', 50000), p('THB', 2500)])).toEqual([
      { currency: 'THB', spent: 3500 },
      { currency: 'JPY', spent: 50000 },
    ])
  })
  it('drops zero totals and breaks ties by code', () => {
    expect(localSpend([p('USD', 0), p('THB', 5), p('EUR', 5)])).toEqual([
      { currency: 'EUR', spent: 5 },
      { currency: 'THB', spent: 5 },
    ])
  })
})
