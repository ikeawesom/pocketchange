import { useMemo } from 'preact/hooks'
import { readJSON } from '../lib/storage.ts'
import { isTrips } from '../trips/trips.ts'

const isStringOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string'

/** Name and currency codes of the active trip; null = No trip. Re-read when `dep` changes (e.g. the route). */
export function useActiveTrip(dep: unknown): { name: string; currencies: string[] } | null {
  return useMemo(() => {
    const id = readJSON<string | null>('activeTrip', isStringOrNull, null)
    if (id === null) return null
    const t = readJSON('trips', isTrips, []).find((x) => x.id === id)
    return t ? { name: t.name, currencies: t.currencies } : null
  }, [dep])
}
