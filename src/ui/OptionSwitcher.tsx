import type { OptionKind, PayOption } from '../engine/types.ts'

const LABELS: Record<OptionKind, string> = {
  exact: 'Exact',
  simplest: 'Fewest pieces',
  cleanChange: 'Clean change',
  onlyOption: 'Only option',
}

interface Props {
  options: PayOption[]
  index: number
  onChange: (i: number) => void
}

export function OptionSwitcher({ options, index, onChange }: Props) {
  if (options.length < 2) return null

  const onKeyDown = (e: KeyboardEvent) => {
    let next = index
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % options.length
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - 1 + options.length) % options.length
    else return
    e.preventDefault()
    onChange(next)
    const group = e.currentTarget as HTMLElement
    ;(group.querySelectorAll('[role=radio]')[next] as HTMLElement | undefined)?.focus()
  }

  return (
    <div class="segmented" role="radiogroup" aria-label="Payment option" onKeyDown={onKeyDown}>
      {options.map((o, i) => (
        <button
          key={o.kind}
          type="button"
          role="radio"
          aria-checked={i === index}
          tabIndex={i === index ? 0 : -1}
          class="segment"
          onClick={() => onChange(i)}
        >
          <span class="segment-name">{LABELS[o.kind]}</span>
          <span class="segment-sub">
            {o.handOverCount} {o.handOverCount === 1 ? 'piece' : 'pieces'}
          </span>
        </button>
      ))}
    </div>
  )
}
