import type { JSX } from 'preact'
import { TABS, routeToHash, type Route, type TabName } from '../lib/router.ts'
import { withViewTransition } from './motion.ts'
import { SettingsIcon, TripsIcon, WalletIcon, PayIcon } from './Icons.tsx'

const LABEL: Record<TabName, string> = { pay: 'Pay', trips: 'Trips', wallet: 'Wallet', settings: 'Settings' }
const ICON: Record<TabName, () => JSX.Element> = {
  pay: PayIcon,
  trips: TripsIcon,
  wallet: WalletIcon,
  settings: SettingsIcon,
}

const target = (name: TabName): Route =>
  name === 'wallet' ? { name, tab: 'holding' } : ({ name } as Route)

export function TabBar({ route }: { route: Route }) {
  const go = (e: Event, name: TabName) => {
    e.preventDefault()
    if (name === route.name) return
    const dir = TABS.indexOf(name) > TABS.indexOf(route.name) ? 'fwd' : 'back'
    withViewTransition(() => {
      location.hash = routeToHash(target(name))
    }, dir)
  }
  return (
    <nav class="tabbar" aria-label="Main" data-tour="tabbar">
      {TABS.map((name) => {
        const Icon = ICON[name]
        return (
          <a
            key={name}
            class="tab"
            href={routeToHash(target(name))}
            aria-current={route.name === name ? 'page' : undefined}
            onClick={(e) => go(e, name)}
          >
            <Icon />
            <span>{LABEL[name]}</span>
          </a>
        )
      })}
    </nav>
  )
}
