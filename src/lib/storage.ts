// localStorage wrapper. Every key is prefixed `pocketchange.`; every read is
// validated by the caller-supplied guard, so a corrupt or foreign value falls
// back to the default instead of crashing the app. Storage failures (private
// mode, quota) are swallowed: the app must keep working without persistence.

export const PREFIX = 'pocketchange.'

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function readJSON<T>(name: string, guard: (v: unknown) => v is T, fallback: T): T {
  const s = store()
  if (!s) return fallback
  try {
    const raw = s.getItem(PREFIX + name)
    if (raw === null) return fallback
    const parsed: unknown = JSON.parse(raw)
    return guard(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(name: string, value: unknown): void {
  const s = store()
  if (!s) return
  try {
    s.setItem(PREFIX + name, JSON.stringify(value))
  } catch {
    /* quota or private mode - ignore */
  }
}

export function remove(name: string): void {
  const s = store()
  if (!s) return
  try {
    s.removeItem(PREFIX + name)
  } catch {
    /* ignore */
  }
}

export const isString = (v: unknown): v is string => typeof v === 'string'
export const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
export const isPositiveNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0
