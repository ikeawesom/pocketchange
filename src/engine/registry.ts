import { ALL_CURRENCIES } from '../data/index.ts'
import type { EngineCurrency } from './types.ts'

/**
 * Code -> currency lookup used by the engine. Deliberately a plain mutable
 * record (as in cash-aid) so tests can register TEST* fixture currencies and
 * delete them afterwards.
 */
export const CURRENCIES: Record<string, EngineCurrency> = Object.fromEntries(
  ALL_CURRENCIES.map((c) => [c.code, c]),
)
