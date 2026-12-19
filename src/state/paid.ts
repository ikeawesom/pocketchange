// Pure core of "Paid": builds the history entry and applies it to wallets, history and trips.
import { recordPayment } from '../history/history.ts'
import { learnCurrency } from '../trips/trips.ts'
import { itemsTotal, pay } from '../wallet/wallet.ts'
import type { History, Payment, PaymentRate, Trip, Wallets } from '../model/types.ts'
import type { PaidInput } from './contract.ts'

export interface PaidContext {
  id: string
  now: number
  today: string
  tripId: string | null
  rate: PaymentRate | null
}

export interface PaidSlice {
  wallets: Wallets
  history: History
  trips: Trip[]
}

export function buildPayment(input: PaidInput, ctx: PaidContext): Payment {
  const p: Payment = {
    id: ctx.id,
    at: ctx.now,
    tripId: ctx.tripId,
    currency: input.currency,
    price: input.price,
    pay: itemsTotal(input.handOver),
    changeTotal: itemsTotal(input.change),
    handOver: input.handOver,
    change: input.change,
    override: input.override,
    rate: ctx.rate,
  }
  if (input.note !== undefined) p.note = input.note
  if (input.category !== undefined) p.category = input.category
  return p
}

/** Wallet is touched only if that currency's wallet is tracked. */
export function applyPaid(
  state: PaidSlice,
  input: PaidInput,
  ctx: PaidContext,
): PaidSlice & { drift: boolean } {
  let wallets = state.wallets
  let drift = false
  const w = state.wallets[input.currency]
  if (w) {
    const r = pay(w, input.handOver, input.change, ctx.today)
    wallets = { ...wallets, [input.currency]: r.wallet }
    drift = r.drift
  }
  return {
    wallets,
    history: recordPayment(state.history, buildPayment(input, ctx)),
    trips: learnCurrency(state.trips, ctx.tripId, input.currency),
    drift,
  }
}
