import type { Currency } from '../data/schema.ts'

interface Props {
  input: string
  currency: Currency
  /** When set, the price is a button (expands the collapsed keypad). */
  onEdit?: () => void
}

/** Shows the string as typed (so "12." and "0.0" stay visible), int part grouped. */
export function formatTyped(input: string): string {
  const [int = '', frac] = input.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return frac === undefined ? grouped : `${grouped}.${frac}`
}

export function PriceDisplay({ input, currency, onEdit }: Props) {
  const empty = input === ''
  const text = `${currency.symbol}${empty ? '0' : formatTyped(input)}`
  const cls = `price${empty ? ' price-empty' : ''}`
  if (onEdit) {
    return (
      <button type="button" class={`${cls} price-btn`} aria-label={`Price ${text}. Edit amount`} onClick={onEdit}>
        {text}
      </button>
    )
  }
  return (
    <div class={cls} aria-label={`Price ${text}`} role="group">
      {text}
    </div>
  )
}
