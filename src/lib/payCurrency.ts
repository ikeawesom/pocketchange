import { ALL_CURRENCIES } from '../data/index.ts'
import { isString, readJSON } from './storage.ts'

/** The currency the Pay screen uses: the saved choice, else the home currency. */
export function payCurrency(home: string): string {
  const saved = readJSON('currency', isString, '')
  return ALL_CURRENCIES.some((c) => c.code === saved) ? saved : home
}

/** Currency behind the trip name hint: nobody needs "Singapore Dec 2026" as an example trip from Singapore. */
export function tripHintCode(code: string, home: string): string {
  if (code !== home) return code
  return home === 'THB' ? 'JPY' : 'THB'
}
