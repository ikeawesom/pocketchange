import type { OptionKind, PayOption } from '../engine/types.ts'

const LABELS: Record<OptionKind, string> = {
  exact: 'Exact',
  simplest: 'Fewest pieces',
  cleanChange: 'Clean change',
  onlyOption: 'Only option',
}

interface Props {
  options: PayOption[]
  /** 0..options.length - 1 = engine option, options.length = My own (always last). */
  index: number
  onChange: (i: number) => void
  /** false (price 0) renders nothing. */
  hasResult: boolean
}

export function OptionSwitcher({ options, index, onChange, hasResult }: Props) {
  if (!hasResult || options.length < 1) return null
  const count = options.length + 1

  const onKeyDown = (e: KeyboardEvent) => {
    let next = index
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % count
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - 1 + count) % count
    else return
    e.preventDefault()
    onChange(next)
    const group = e.currentTarget as HTMLElement
    ;(group.querySelectorAll('[role=radio]')[next] as HTMLElement | undefined)?.focus()
  }

  return (
    <div
      class="segmented"
      data-tour="pay-options"
      role="radiogroup"
      aria-label="Payment option"
      style={{ '--n': count, '--i': index }}
      onKeyDown={onKeyDown}
    >
      <span class="segment-pill" aria-hidden="true" />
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
      <button
        type="button"
        role="radio"
        aria-checked={index === options.length}
        tabIndex={index === options.length ? 0 : -1}
        class="segment"
        onClick={() => onChange(options.length)}
      >
        <span class="segment-name">My own</span>
        <span class="segment-sub">pick notes</span>
      </button>
    </div>
  )
}
