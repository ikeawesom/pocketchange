import { useRef } from 'preact/hooks'
import { Backspace, ChevronDown } from './Icons.tsx'

interface Props {
  minorUnits: number
  onKey: (key: string) => void
  /** Currency code, for the disabled decimal key's label. */
  code: string
  /** Collapsed by the hide arrow (the pinned bar in PayScreen takes over). */
  collapsed?: boolean
  /** A result exists, so the keypad can be hidden. */
  canDone?: boolean
  onDone?: () => void
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'back'],
]

const LONG_PRESS_MS = 500

export function Keypad({ minorUnits, onKey, code, collapsed = false, canDone = false, onDone }: Props) {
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
      <div class="keypad-wrap" data-collapsed={collapsed ? 'true' : 'false'} aria-hidden={collapsed ? 'true' : undefined}>
        <div class="keypad-inner">
          <button
            type="button"
            class="key-hide"
            data-tour="pay-done"
            disabled={!canDone}
            aria-label={canDone ? 'Hide keypad' : 'Hide keypad - type a price first'}
            onClick={onDone}
          >
            <ChevronDown />
          </button>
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
            aria-label={k === '.' ? (disabled ? `Decimal point - not used in ${code}` : 'Decimal point') : k}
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
