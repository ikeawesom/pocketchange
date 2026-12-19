// Pure view helpers for the Wallet tab. No storage, no DOM.
import type { Wallets } from '../../model/types.ts'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Tracked currency codes: Pay currency first, then most recently updated, then by code. */
export function sortWalletCodes(wallets: Wallets, payCode: string): string[] {
  return Object.keys(wallets).sort((a, b) => {
    if (a === payCode) return -1
    if (b === payCode) return 1
    const ua = wallets[a].updatedOn ?? ''
    const ub = wallets[b].updatedOn ?? ''
    if (ua !== ub) return ua < ub ? 1 : -1
    return a < b ? -1 : 1
  })
}

const pad = (n: number) => String(n).padStart(2, '0')
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** 'YYYY-MM-DD' -> "Today", "Yesterday", else "Mon 14 Dec". `now` is the device-local clock. */
export function dayLabel(day: string, now: Date): string {
  if (day === localDay(now)) return 'Today'
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (day === localDay(y)) return 'Yesterday'
  const [yy, mm, dd] = day.split('-').map(Number)
  const dow = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay()
  return `${DAYS[dow]} ${dd} ${MONTHS[mm - 1]}`
}

/** 'YYYY-MM-DD' -> "today", "yesterday", else "14 Dec" (adds the year when not the current one). */
export function shortDay(day: string, now: Date): string {
  if (day === localDay(now)) return 'today'
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (day === localDay(y)) return 'yesterday'
  const [yy, mm, dd] = day.split('-').map(Number)
  if (!yy || !mm || !dd) return day
  return `${dd} ${MONTHS[mm - 1]}${yy === now.getFullYear() ? '' : ` ${yy}`}`
}

/** Epoch ms -> "14:05" in the device zone. */
export function timeLabel(at: number): string {
  const d = new Date(at)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Minor units -> editable major string ("1000", "12.50"); '' for 0. */
export function minorToMajor(minor: number, exponent: number): string {
  if (!(minor > 0)) return ''
  if (exponent === 0) return String(minor)
  const s = String(minor).padStart(exponent + 1, '0')
  const out = `${s.slice(0, -exponent)}.${s.slice(-exponent)}`
  return out.replace(/\.?0+$/, '')
}
