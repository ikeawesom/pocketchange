import type { ComponentChildren } from 'preact'
import { BackIcon } from './Icons.tsx'

interface AppBarProps {
  title: string
  /** Shows a back icon button on the left. */
  onBack?: () => void
  /** Right-side icon actions. */
  right?: ComponentChildren
  /** data-tour anchor on the bar. */
  tourId?: string
}

export function AppBar({ title, onBack, right, tourId }: AppBarProps) {
  return (
    <header class="appbar" data-tour={tourId}>
      <div class="appbar-inner">
        {onBack && (
          <button type="button" class="icon-btn appbar-back" aria-label="Back" onClick={onBack}>
            <BackIcon />
          </button>
        )}
        <h1 class="appbar-title">{title}</h1>
        {right && <div class="appbar-right">{right}</div>}
      </div>
    </header>
  )
}
