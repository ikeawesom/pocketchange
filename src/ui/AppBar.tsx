import type { ComponentChildren } from 'preact'
import { BackIcon } from './Icons.tsx'
import { UpdateBar } from './update/UpdateBar.tsx'

interface AppBarProps {
  title?: string
  /** Replaces the title (e.g. Pay's trip switcher). */
  left?: ComponentChildren
  /** Shows a back icon button on the left. */
  onBack?: () => void
  /** Right-side icon actions. */
  right?: ComponentChildren
  /** data-tour anchor on the bar. */
  tourId?: string
}

export function AppBar({ title, left, onBack, right, tourId }: AppBarProps) {
  return (
    <header class="appbar" data-tour={tourId}>
      <div class="appbar-inner">
        {onBack && (
          <button type="button" class="icon-btn appbar-back" aria-label="Back" onClick={onBack}>
            <BackIcon />
          </button>
        )}
        {left ?? <h1 class="appbar-title">{title}</h1>}
        {right && <div class="appbar-right">{right}</div>}
      </div>
      <UpdateBar />
    </header>
  )
}
