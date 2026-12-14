import { useEffect, useRef, useState } from 'preact/hooks'
import { prefersReducedMotion } from './motion.ts'

const DURATION_MS = 300

interface Props {
  value: number
  format: (n: number) => string
}

/** Counts from 0 (on mount) or the previous value up to `value`; instant under reduced motion. */
export function CountUp({ value, format }: Props) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0))
  const from = useRef(shown)

  useEffect(() => {
    if (prefersReducedMotion() || from.current === value) {
      from.current = value
      setShown(value)
      return
    }
    const a = from.current
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS)
      const eased = 1 - Math.pow(1 - t, 3)
      const v = t === 1 ? value : Math.round(a + (value - a) * eased)
      from.current = v
      setShown(v)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])

  return <>{format(shown)}</>
}
