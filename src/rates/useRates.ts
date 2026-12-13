import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { readJSON, writeJSON } from '../lib/storage'
import {
  fetchRates,
  isOverrides,
  isRatesCache,
  isStale,
  type RatesCache,
} from './rates'

export function useRates(home: string): {
  cache: RatesCache | null
  overrides: Record<string, number>
  refreshing: boolean
  error: string | null
  refresh: () => void
  setOverride: (code: string, rate: number | null) => void
} {
  const [cache, setCache] = useState<RatesCache | null>(() => readJSON('rates', isRatesCache, null as RatesCache | null))
  const [overrides, setOverrides] = useState<Record<string, number>>(() =>
    readJSON('rateOverrides', isOverrides, {}),
  )
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)
  const cacheRef = useRef(cache)
  cacheRef.current = cache

  const refresh = useCallback(() => {
    if (busy.current) return
    busy.current = true
    setRefreshing(true)
    fetchRates(home, Date.now())
      .then((fresh) => {
        writeJSON('rates', fresh)
        setCache(fresh)
        setError(null)
      })
      .catch(() => {
        setError(
          typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'Offline - using saved rates'
            : "Couldn't update rates - using saved rates",
        )
      })
      .finally(() => {
        busy.current = false
        setRefreshing(false)
      })
  }, [home])

  useEffect(() => {
    const maybe = () => {
      if (navigator.onLine !== false && isStale(cacheRef.current, home, Date.now())) refresh()
    }
    maybe()
    window.addEventListener('online', maybe)
    return () => window.removeEventListener('online', maybe)
  }, [home, refresh])

  const setOverride = useCallback((code: string, rate: number | null) => {
    setOverrides((prev) => {
      const next = { ...prev }
      if (rate === null || !Number.isFinite(rate) || rate <= 0) delete next[code]
      else next[code] = rate
      writeJSON('rateOverrides', next)
      return next
    })
  }, [])

  return { cache, overrides, refreshing, error, refresh, setOverride }
}
