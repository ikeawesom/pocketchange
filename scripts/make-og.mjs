// Renders public/og.png (1200x630 link preview). Run: node scripts/make-og.mjs
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('..', import.meta.url))
const uri = (path, mime) => `data:${mime};base64,${readFileSync(root + path).toString('base64')}`
const font = (weight) => `@font-face { font-family: 'DM Sans'; font-weight: ${weight}; src: url(${uri(`node_modules/@fontsource/dm-sans/files/dm-sans-latin-${weight}-normal.woff2`, 'font/woff2')}) format('woff2'); }`

// Chip colours: src/data/currencies/THB.ts. Theme values: :root in src/index.css.
const note = (label, color, count) => `<div class="row"><span class="note" style="background:${color}">${label}</span>${count ? `<b>x${count}</b>` : ''}</div>`
const coin = (label, count) => `<div class="row"><span class="coin">${label}</span><b>x${count}</b></div>`

const html = `<!doctype html><meta charset="utf-8"><style>
${font(400)}
${font(700)}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 1200px; height: 630px; background: #ecebe4; color: #1b2433; font-family: 'DM Sans', system-ui, 'Segoe UI', sans-serif; display: flex; align-items: center; gap: 56px; padding: 0 64px; }
.left { flex: 1; }
img { width: 112px; height: 112px; border-radius: 24px; display: block; }
h1 { font-size: 92px; line-height: 1; letter-spacing: -0.02em; margin: 32px 0 24px; }
p { font-size: 40px; line-height: 1.3; }
small { display: block; font-size: 28px; color: #5b6678; margin-top: 32px; }
.card { width: 440px; background: #f6f4ef; border: 2px solid #d3cfc3; border-radius: 20px; padding: 24px 36px; }
.price { font-size: 68px; font-weight: 700; line-height: 1; padding-bottom: 14px; border-bottom: 2px solid #d3cfc3; }
.label { font-size: 26px; color: #5b6678; margin: 12px 0 8px; }
.row { display: flex; align-items: center; gap: 18px; margin-top: 8px; }
.row b { font-size: 32px; }
.note { width: 190px; height: 56px; border-radius: 8px; color: #FFFFFF; border: 2px solid rgba(0,0,0,0.18); font-size: 32px; font-weight: 700; display: grid; place-items: center; }
.coin { width: 66px; height: 66px; border-radius: 50%; background: #B9BDC1; color: #14171A; border: 2px solid rgba(0,0,0,0.18); font-size: 28px; font-weight: 700; display: grid; place-items: center; }
.coins { display: flex; gap: 40px; }
.back { border-top: 2px solid #d3cfc3; margin-top: 16px; }
.back strong { display: block; font-size: 40px; color: #1b7340; }
.back .label { margin-bottom: 4px; }
</style>
<div class="left">
  <img src="${uri('public/pwa-512x512.png', 'image/png')}" alt="">
  <h1>PocketChange</h1>
  <p>See which notes to hand over, and what change to expect.</p>
  <small>Free - works offline - no account</small>
</div>
<div class="card">
  <div class="price">฿1,235</div>
  <div class="label">Hand over</div>
  ${note('฿1,000', '#6D4C41')}
  ${note('฿100', '#C62828', 2)}
  <div class="coins">${coin('฿10', 3)}${coin('฿1', 5)}</div>
  <div class="back"><div class="label">You get back</div><strong>No change</strong></div>
</div>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.setContent(html)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: root + 'public/og.png' })
await browser.close()
