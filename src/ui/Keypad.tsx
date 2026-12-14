import { useRef } from 'preact/hooks'
import { Backspace } from './Icons.tsx'

interface Props {
  minorUnits: number
  onKey: (key: string) => void
  /** Collapsed to a slim "Edit amount" bar (price > 0 with a result showing). */
  collapsed?: boolean
  /** A result is showing, so the keypad may be collapsed (shows the handle). */
  canCollapse?: boolean
  priceText?: string
  onExpand?: () => void
  onCollapse?: () => void
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'back'],
]

const LONG_PRESS_MS = 500

export function Keypad({ minorUnits, onKey, collapsed = false, canCollapse = false, priceText = '', onExpand, onCollapse }: Props) {
  const timer = useRef<number | undefined>(undefined)
  const longPressed = useRef(false)

  const startBack = () => {
    longPressed.current = false
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      longPressed.current = true
      onKey('clear')
    }, LONG_PRESS_MS)
  }
  const cancelBack = () => window.clearTimeout(timer.current)

  return (
    <div class="keypad-area">
      {collapsed && (
        <button type="button" class="keypad-bar" aria-expanded="false" onClick={onExpand}>
          <span>Edit amount</span>
          <strong>{priceText}</strong>
        </button>
      )}
      <div class="keypad-wrap" data-collapsed={collapsed ? 'true' : 'false'} aria-hidden={collapsed ? 'true' : undefined}>
        <div class="keypad-inner">
          {canCollapse && !collapsed && (
            <button type="button" class="keypad-handle" aria-expanded="true" aria-label="Hide keypad" onClick={onCollapse}>
              <span aria-hidden="true" />
            </button>
          )}
    <div class="keypad" role="group" aria-label="Price keypad">
      {ROWS.flat().map((k) => {
        if (k === 'back') {
          return (
            <button
              key={k}
              type="button"
              class="key key-back"
              aria-label="Delete last digit (hold to clear)"
              onPointerDown={startBack}
              onPointerUp={cancelBack}
              onPointerLeave={cancelBack}
              onPointerCancel={cancelBack}
              onContextMenu={(e) => e.preventDefault()}
              onClick={() => {
                if (longPressed.current) longPressed.current = false
                else onKey('back')
              }}
            >
              <Backspace />
            </button>
          )
        }
        const disabled = k === '.' && minorUnits === 0
        return (
          <button
            key={k}
            type="button"
            class="key"
            disabled={disabled}
            aria-label={k === '.' ? 'Decimal point' : k}
            onClick={() => onKey(k)}
          >
            {k}
          </button>
        )
      })}
    </div>
        </div>
      </div>
    </div>
  )
}
