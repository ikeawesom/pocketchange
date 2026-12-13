// Pure display helpers for the rates UI. Rates are floats by nature; money never passes through here.

/** A rate to 4 significant figures, no exponent, no trailing zeros (26.1, 0.006543, 1235000). */
export function formatRate(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return ''
  const r = Number(rate.toPrecision(4))
  const decimals = Math.min(20, Math.max(0, 3 - Math.floor(Math.log10(r))))
  const s = r.toFixed(decimals)
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s
}

/** "1 SGD = 26.1 THB" */
export function rateText(home: string, code: string, rate: number): string {
  return `1 ${home} = ${formatRate(rate)} ${code}`
}

/** Strict positive decimal for a manual rate ("26", "26.15", ".5"); null otherwise. */
export function parseRate(input: string): number | null {
  const s = input.trim()
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : null
}
