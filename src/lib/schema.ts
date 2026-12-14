// Schema gate: a stored schema other than SCHEMA_VERSION wipes every app key (no migration).
import { SCHEMA_VERSION } from '../model/types.ts'
import { PREFIX, readJSON, writeJSON } from './storage.ts'

const isNumber = (v: unknown): v is number => typeof v === 'number'

/** Returns true if old data was wiped. */
export function ensureSchema(): boolean {
  if (readJSON('schema', isNumber, 0) === SCHEMA_VERSION) return false
  try {
    if (typeof localStorage !== 'undefined') {
      const keys: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith(PREFIX)) keys.push(k)
      }
      for (const k of keys) localStorage.removeItem(k)
    }
  } catch {
    /* ignore */
  }
  writeJSON('schema', SCHEMA_VERSION)
  return true
}
