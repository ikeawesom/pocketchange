import { useEffect, useRef } from 'preact/hooks'
import { prefersReducedMotion } from './motion.ts'

const PIECES = 70
const DURATION_MS = 1400
const FADE_S = 0.4
const GRAVITY = 450
const COLOURS = ['--accent', '--accent-fg', '--warn', '--ok']

/** One burst from the centre of its box; renders nothing under reduced motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    const css = getComputedStyle(canvas)
    const colours = COLOURS.map((name) => css.getPropertyValue(name).trim())
    const pieces = Array.from({ length: PIECES }, (_, i) => {
      const angle = Math.random() * Math.PI * 2
      const speed = 80 + Math.random() * 220
      return {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 200,
        spin: (Math.random() - 0.5) * 16,
        size: 7 + Math.random() * 5,
        colour: colours[i % colours.length],
      }
    })

    let start: number | undefined
    let frame = 0
    const draw = (now: number) => {
      start ??= now
      const t = (now - start) / 1000
      ctx.clearRect(0, 0, w, h)
      if (t * 1000 >= DURATION_MS) return
      ctx.globalAlpha = Math.min(1, (DURATION_MS / 1000 - t) / FADE_S)
      for (const p of pieces) {
        ctx.save()
        ctx.translate(w / 2 + p.vx * t, h / 2 + p.vy * t + GRAVITY * t * t)
        ctx.rotate(p.spin * t)
        ctx.fillStyle = p.colour
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        ctx.restore()
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return prefersReducedMotion() ? null : <canvas class="confetti" ref={ref} aria-hidden="true" />
}
