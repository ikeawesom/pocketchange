import type { Currency } from '../data/schema.ts'
import { ChevronDown, Guide, SettingsIcon, WalletIcon } from './Icons.tsx'

interface Props {
  currency: Currency
  onOpen: (sheet: 'currency' | 'guide') => void
}

export function TopBar({ currency, onOpen }: Props) {
  return (
    <header class="topbar">
      <button
        type="button"
        class="currency-btn"
        aria-haspopup="dialog"
        aria-label={`Currency: ${currency.name} (${currency.code}). Change`}
        onClick={() => onOpen('currency')}
      >
        <span class="currency-code">{currency.code}</span>
        <span class="currency-name">{currency.name}</span>
        <ChevronDown />
      </button>
      <div class="topbar-actions">
        <button type="button" class="icon-btn" aria-label="Note guide" aria-haspopup="dialog" onClick={() => onOpen('guide')}>
          <Guide />
        </button>
        <button type="button" class="icon-btn" aria-label="Wallet" onClick={() => (location.hash = '#/wallet/holding')}>
          <WalletIcon />
        </button>
        <button type="button" class="icon-btn" aria-label="Settings" onClick={() => (location.hash = '#/settings')}>
          <SettingsIcon />
        </button>
      </div>
    </header>
  )
}
