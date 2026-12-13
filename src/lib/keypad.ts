// Pure price-entry reducer. The state is the typed string; money is only
// produced at the end by toMinor, with string maths (no floats).

const MAX_INT_DIGITS = 9

export function pressKey(input: string, key: string, minorUnits: number): string {
  if (key === 'clear') return ''
  if (key === 'back') return input.slice(0, -1)

  if (key === '.') {
    if (minorUnits === 0 || input.includes('.')) return input
    return input === '' ? '0.' : input + '.'
  }

  if (!/^[0-9]$/.test(key)) return input

  const dot = input.indexOf('.')
  if (dot >= 0) {
    return input.length - dot - 1 >= minorUnits ? input : input + key
  }
  if (input === '0') return key // no leading zeros ("0" + "5" -> "5", "0" + "0" -> "0")
  return input.length >= MAX_INT_DIGITS ? input : input + key
}

/** Typed string -> integer minor units. "" -> 0. */
export function toMinor(input: string, minorUnits: number): number {
  if (input === '') return 0
  const [int = '', frac = ''] = input.split('.')
  const fracPadded = frac.padEnd(minorUnits, '0').slice(0, minorUnits)
  return Number((int || '0') + fracPadded)
}
