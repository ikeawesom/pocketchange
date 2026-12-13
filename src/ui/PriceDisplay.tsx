import type { Currency } from '../data/schema.ts'

interface Props {
  input: string
  currency: Currency
}

/** Shows the string as typed (so "12." and "0.0" stay visible), int part grouped. */
function formatTyped(input: string): string {
  const [int = '', frac] = input.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return frac === undefined ? grouped : `${grouped}.${frac}`
}

export function PriceDisplay({ input, currency }: Props) {
  const empty = input === ''
  const text = `${currency.symbol}${empty ? '0' : formatTyped(input)}`
  return (
    <div class={`price${empty ? ' price-empty' : ''}`} aria-label={`Price ${text}`} role="group">
      {text}
    </div>
  )
}
