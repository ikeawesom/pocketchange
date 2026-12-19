import { useEffect, useState } from 'preact/hooks'
import { withViewTransition } from '../ui/motion.ts'

export type WalletTab = 'holding' | 'history'

export type Route =
  | { name: 'pay' }
  | { name: 'trips'; id?: string }
  | { name: 'wallet'; tab: WalletTab }
  | { name: 'settings'; section?: string }

export type TabName = Route['name']
export const TABS: TabName[] = ['pay', 'trips', 'wallet', 'settings']

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const arg = parts[1] ? decodeURIComponent(parts[1]) : undefined
  switch (parts[0]) {
    case 'trips':
      return arg ? { name: 'trips', id: arg } : { name: 'trips' }
    case 'wallet':
      return { name: 'wallet', tab: arg === 'history' ? 'history' : 'holding' }
    case 'settings':
      return arg ? { name: 'settings', section: arg } : { name: 'settings' }
    default:
      return { name: 'pay' }
  }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'pay':
      return '#/pay'
    case 'trips':
      return route.id ? `#/trips/${encodeURIComponent(route.id)}` : '#/trips'
    case 'wallet':
      return `#/wallet/${route.tab}`
    case 'settings':
      return route.section ? `#/settings/${encodeURIComponent(route.section)}` : '#/settings'
  }
}

const hasWindow = typeof window !== 'undefined'
let current: Route = parseRoute(hasWindow ? location.hash : '')
const listeners = new Set<() => void>()

function setRoute(hash: string) {
  current = parseRoute(hash)
  listeners.forEach((l) => l())
}

// Browser back/forward and typed URLs (in-app navigation never relies on these).
const sync = () => {
  if (routeToHash(parseRoute(location.hash)) !== routeToHash(current)) setRoute(location.hash)
}
if (hasWindow) {
  window.addEventListener('hashchange', sync)
  window.addEventListener('popstate', sync)
}

/** Navigate to a hash route with the shared cross-fade. Use for EVERY in-app route change. */
export function navigate(hash: string, opts?: { replace?: boolean }): void {
  const h = hash.startsWith('#') ? hash : `#${hash}`
  if (opts?.replace) history.replaceState(null, '', h)
  else history.pushState(null, '', h)
  withViewTransition(() => setRoute(h))
}

export function useRoute(): Route {
  const [route, setState] = useState<Route>(current)
  useEffect(() => {
    const on = () => setState(current)
    listeners.add(on)
    on()
    return () => {
      listeners.delete(on)
    }
  }, [])
  return route
}
