// Renders the app icons in public/ from one drawing. Run: node scripts/make-icons.mjs, then make-og.mjs
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'

const NAVY = '#0e1726', TERRA = '#C8553D', CREAM = '#F6F4EF', GOLD = '#E9B949', GOLD_DARK = '#B98722'
// A pocket holding a note and a coin. `scale` grows the mark; maskable keeps it inside the round crop.
const icon = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" fill="${NAVY}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -266)">
    <g transform="rotate(-9 214 200)"><rect x="150" y="112" width="128" height="190" rx="14" fill="${CREAM}"/><circle cx="214" cy="172" r="25" fill="none" stroke="${TERRA}" stroke-width="10"/></g>
    <circle cx="312" cy="196" r="58" fill="${GOLD}"/><circle cx="312" cy="196" r="39" fill="none" stroke="${GOLD_DARK}" stroke-width="7.5"/>
    <path d="M136 236 H376 V340 Q376 368 352 382 L270 424 Q256 431 242 424 L160 382 Q136 368 136 340 Z" fill="${TERRA}"/>
    <path d="M158 270 H354" stroke="${CREAM}" stroke-width="9" stroke-dasharray="20 13" stroke-linecap="round" fill="none"/>
  </g></svg>`
const files = [['pwa-512x512', 512, 1.18], ['pwa-192x192', 192, 1.18], ['maskable-512x512', 512, 1], ['apple-touch-icon', 180, 1.12], ['favicon', 64, 1.36]]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, size, scale] of files) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${icon(scale)}`)
  await page.screenshot({ path: fileURLToPath(new URL(`../public/${name}.png`, import.meta.url)) })
}
await browser.close()
