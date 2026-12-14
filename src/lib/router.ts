import { useEffect, useState } from 'preact/hooks'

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

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash))
  useEffect(() => {
    const on = () => setRoute(parseRoute(location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
