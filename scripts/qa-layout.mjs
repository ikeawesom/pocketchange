// Layout QA: node scripts/qa-layout.mjs [baseUrl=http://localhost:4173] [--browsers=chromium,webkit] [--shots]
// Assumes a server is already running. Checks the layout contract in .scratch/v-contracts.md.
import { chromium, webkit } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const base = (args.find((a) => /^https?:/.test(a)) ?? 'http://localhost:4173').replace(/\/$/, '')
const browserNames = (args.find((a) => a.startsWith('--browsers='))?.slice(11) ?? 'chromium,webkit').split(',')
const shots = args.includes('--shots')
const ENGINES = { chromium, webkit }

const SCHEMA = Number(/SCHEMA_VERSION\s*=\s*(\d+)/.exec(readFileSync('src/model/types.ts', 'utf8'))[1])
const TRIP_ID = 'qa-trip-1'
const NOW = Date.now()

// Storage shapes derived from src/lib/schema.ts, use-tour-state.ts, trips.ts, wallet.ts, rates.ts.
const common = {
  schema: SCHEMA,
  onboarding: 'done',
  tour: { mainPending: false, seen: ['trips', 'wallet', 'history'] },
  'tip.guide': true,
  home: 'SGD',
  currency: 'THB',
}
const SEEDS = {
  seeded: {
    ...common,
    trips: [{ id: TRIP_ID, name: 'Bangkok', currencies: ['THB'], createdAt: NOW - 86400000 }],
    activeTrip: TRIP_ID,
    'wallet.THB': { v: 1, counts: { 100000: 1, 10000: 3, 1000: 4, 100: 5 }, updatedOn: '2026-12-20' },
    rates: { v: 1, base: 'SGD', fetchedAt: NOW, providerUpdatedAt: NOW, rates: { SGD: 1, THB: 26.26 } },
  },
  empty: { ...common },
}

const ROUTES = [
  '#/pay', '#/trips', `#/trips/${TRIP_ID}`, '#/wallet/holding', '#/wallet/history',
  '#/settings', '#/settings/currency', '#/settings/appearance', '#/settings/data',
]
const VIEWPORTS = [{ width: 375, height: 812 }, { width: 375, height: 667 }]
const SCHEMES = ['light', 'dark']
const EMPTY_SEL = '.empty, .pay-empty, .trips-muted, .trips-empty, .wl-empty, .wl-none'
const slug = (r) => r.replace(/^#\//, '').replace(/[^\w-]+/g, '-') || 'root'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const r1 = (n) => Math.round(n * 10) / 10

const results = []
function rec(ctx, route, check, status, detail = '') {
  results.push({ ...ctx, route, check, status, detail })
  console.log([ctx.browser, `${ctx.w}x${ctx.h}`, ctx.scheme, ctx.variant, route, check, status, detail].join(' | '))
}

function seedScript(seed) {
  return `(() => { try { const s = ${JSON.stringify(seed)}; for (const k of Object.keys(s)) localStorage.setItem('pocketchange.' + k, JSON.stringify(s[k])) } catch {} })()`
}

async function newPage(browser, ctx, seed) {
  const context = await browser.newContext({
    viewport: { width: ctx.w, height: ctx.h },
    colorScheme: ctx.scheme,
    serviceWorkers: 'block',
    reducedMotion: 'no-preference',
  })
  await context.addInitScript(seedScript(seed))
  const page = await context.newPage()
  return { context, page }
}

async function open(page, hash) {
  await page.goto(`${base}/${hash}`, { waitUntil: 'load' })
  await page.waitForSelector('.appbar', { timeout: 8000 }).catch(() => {})
  await sleep(700)
}

// Runs in the page: all static layout measurements for one route.
function measure(vw) {
  const rect = (el) => {
    const r = el.getBoundingClientRect()
    return { left: r.left, top: r.top, width: r.width, height: r.height }
  }
  const bars = [...document.querySelectorAll('.appbar')]
  const app = document.querySelector('.app')
  const mains = [...document.querySelectorAll('.main')]
  const out = { bars: bars.length, barParentApp: bars[0] ? bars[0].parentElement === app : false, bar: bars[0] ? rect(bars[0]) : null }
  out.overflow = []
  for (const el of [app, ...mains]) if (el && el.scrollWidth > el.clientWidth + 1) out.overflow.push(`${el.className} ${el.scrollWidth}>${el.clientWidth}`)
  const de = document.documentElement
  out.docOverflow = de.scrollWidth > innerWidth + 1 ? `${de.scrollWidth}>${innerWidth}` : ''
  out.mainsAll = mains.length
  out.mainsDirect = app ? [...app.children].filter((c) => c.classList.contains('main')).length : 0
  const path = (el) => {
    const parts = []
    for (let e = el; e && e.nodeType === 1 && parts.length < 4; e = e.parentElement) {
      parts.unshift(e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''))
    }
    return parts.join(' > ')
  }
  out.motifs = []
  out.dashed = []
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el)
    const mask = (cs.maskImage || '') + (cs.webkitMaskImage || '')
    if (mask.includes('conic-gradient')) out.motifs.push('mask-conic ' + path(el))
    if ((cs.backgroundImage || '').includes('radial-gradient(circle at 8px 0')) out.motifs.push('tear-dots ' + path(el))
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      if (cs['border' + side + 'Style'] === 'dashed' && parseFloat(cs['border' + side + 'Width']) > 0) out.dashed.push(`${side.toLowerCase()} ${path(el)}`)
    }
  }
  const vis = (el) => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
  }
  out.empties = [...document.querySelectorAll(EMPTY_SEL_PLACEHOLDER)].filter(vis).map((e) => e.className)
  return out
}
const measureSrc = measure.toString().replace('EMPTY_SEL_PLACEHOLDER', JSON.stringify(EMPTY_SEL))

async function checkRoute(page, ctx, route) {
  await open(page, route)
  const vw = ctx.w
  const m = await page.evaluate(`(${measureSrc})(${vw})`)
  // a
  if (m.bars !== 1) rec(ctx, route, 'a.appbar', 'FAIL', `appbar count=${m.bars}`)
  else {
    const b = m.bar
    const ok = m.barParentApp && Math.abs(b.left) <= 1 && Math.abs(b.top) <= 1 && Math.abs(b.width - vw) <= 1
    rec(ctx, route, 'a.appbar', ok ? 'PASS' : 'FAIL', `parentApp=${m.barParentApp} rect=${r1(b.left)},${r1(b.top)},${r1(b.width)}`)
  }
  // b
  const ovf = [...m.overflow, ...(m.docOverflow ? ['doc ' + m.docOverflow] : [])]
  rec(ctx, route, 'b.overflow', ovf.length ? 'FAIL' : 'PASS', ovf.join('; '))
  // c
  const before = await page.evaluate(() => {
    const bar = document.querySelector('.appbar'), main = document.querySelector('.main')
    const r = bar?.getBoundingClientRect()
    return r ? { r: [r.left, r.top, r.width, r.height], scrollable: !!main && main.scrollHeight > main.clientHeight + 1 } : null
  })
  if (!before) rec(ctx, route, 'c.stable', 'FAIL', 'no appbar')
  else if (!before.scrollable) rec(ctx, route, 'c.stable', 'PASS', 'not scrollable')
  else {
    const after = await page.evaluate(async () => {
      const main = document.querySelector('.main')
      main.scrollTop = main.scrollHeight
      await new Promise((r) => setTimeout(r, 200))
      const r = document.querySelector('.appbar')?.getBoundingClientRect()
      return r ? [r.left, r.top, r.width, r.height] : null
    })
    const same = after && after.every((v, i) => Math.abs(v - before.r[i]) <= 0.5)
    rec(ctx, route, 'c.stable', same ? 'PASS' : 'FAIL', `before=${before.r.map(r1)} after=${after?.map(r1)}`)
  }
  // d
  rec(ctx, route, 'd.main', m.mainsDirect === 1 && m.mainsAll === 1 ? 'PASS' : 'FAIL', `direct=${m.mainsDirect} total=${m.mainsAll}`)
  // e
  const e = [...m.motifs, ...m.dashed.map((d) => 'dashed ' + d)]
  rec(ctx, route, 'e.motifs', e.length ? 'FAIL' : 'PASS', e.slice(0, 4).join('; ') + (e.length > 4 ? ` (+${e.length - 4})` : ''))
  // f
  if (ctx.variant === 'empty') rec(ctx, route, 'f.empty', m.empties.length > 1 ? 'FAIL' : 'PASS', `visible=${m.empties.length} ${m.empties.join(',')}`)
  if (shots) {
    mkdirSync('.scratch/qa-shots', { recursive: true })
    await page.screenshot({ path: `.scratch/qa-shots/${ctx.browser}-${ctx.w}x${ctx.h}-${ctx.scheme}-${ctx.variant}-${slug(route)}.png`, fullPage: true }).catch(() => {})
  }
}

async function checkNav(browser, ctx, seed) {
  const { context, page } = await newPage(browser, ctx, seed)
  try {
    await open(page, '#/pay')
    for (const label of ['Trips', 'Wallet', 'Settings', 'Pay']) {
      const samples = await page.evaluate(async (label) => {
        const tab = [...document.querySelectorAll('.tabbar .tab')].find((t) => t.textContent.trim() === label)
        const out = []
        const sample = () => {
          const r = document.querySelector('.appbar')?.getBoundingClientRect()
          out.push(r ? [r.left, r.width] : null)
        }
        tab.click()
        for (let t = 0; t <= 400; t += 30) { sample(); await new Promise((r) => setTimeout(r, 30)) }
        await new Promise((r) => setTimeout(r, 500))
        sample()
        return out
      }, label)
      const last = samples[samples.length - 1]
      const ok = last && Math.abs(last[0]) <= 1 && Math.abs(last[1] - ctx.w) <= 1
      const bad = samples.filter((s) => !s || Math.abs(s[0]) > 1 || Math.abs(s[1] - ctx.w) > 1).length
      // Final state decides PASS/FAIL; mid-transition deviations are reported.
      rec(ctx, 'tab:' + label, 'nav.bar', ok ? 'PASS' : 'FAIL', `final=${last ? last.map(r1) : 'none'} offSamples=${bad}/${samples.length}`)
    }
  } catch (err) {
    rec(ctx, 'tabs', 'nav.bar', 'FAIL', String(err).slice(0, 120))
  } finally {
    await context.close()
  }
}

async function checkBadge(browser, ctx, seed) {
  const { context, page } = await newPage(browser, ctx, seed)
  try {
    await open(page, '#/settings')
    // tour-host listens for 'pc:tour' reset -> toast('Tips reset')
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('pc:tour', { detail: 'reset' })))
    await page.waitForSelector('.confirm-pop', { timeout: 3000 })
    await sleep(500)
    const m = await page.evaluate(() => {
      const r = document.querySelector('.confirm-pop')?.getBoundingClientRect()
      return r ? { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: innerWidth, h: innerHeight } : null
    })
    const ok = m && Math.abs(m.cx - m.w / 2) <= 1 && Math.abs(m.cy - m.h / 2) <= 1
    rec(ctx, 'settings', 'badge.centred', ok ? 'PASS' : 'FAIL', m ? `centre=${r1(m.cx)},${r1(m.cy)} of ${m.w}x${m.h}` : 'badge missing')
  } catch (err) {
    rec(ctx, 'settings', 'badge.centred', 'FAIL', String(err).slice(0, 120))
  } finally {
    await context.close()
  }
}

async function checkSheet(browser, ctx, seed) {
  const { context, page } = await newPage(browser, ctx, seed)
  try {
    await open(page, '#/pay')
    const guide = page.locator('[aria-label="Notes and coins guide"]')
    await guide.click()
    await page.waitForSelector('.sheet', { timeout: 3000 })
    await sleep(500)
    // Backdrop point outside the panel; a sticky bar stacked above the scrim would hide the corner.
    const pt = await page.evaluate(() => {
      const top = document.querySelector('.sheet').getBoundingClientRect().top
      for (let y = 2; y < top; y += 4) if (document.elementFromPoint(5, y)?.classList.contains('sheet-backdrop')) return { x: 5, y, covered: y > 2 }
      return null
    })
    if (!pt) throw new Error('backdrop not reachable: covered by another element (appbar above scrim?)')
    // The scrim must cover the app bar: its centre hit-tests to the backdrop, not a bar control.
    const barHit = await page.evaluate(() => {
      const r = document.querySelector('.appbar').getBoundingClientRect()
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return el?.classList.contains('sheet-backdrop') ? 'backdrop' : (el?.className || el?.tagName || 'none')
    })
    rec(ctx, '#/pay', 'sheet.covers-bar', barHit === 'backdrop' ? 'PASS' : 'FAIL', `hit=${barHit}`)
    await page.mouse.click(pt.x, pt.y)
    await sleep(50)
    const at50 = await page.locator('.sheet').count()
    await sleep(550)
    const at600 = await page.locator('.sheet').count()
    rec(ctx, '#/pay', 'sheet.exit-anim', at50 >= 1 && at600 === 0 ? 'PASS' : 'FAIL', `at50ms=${at50} at600ms=${at600}`)

    await guide.click()
    await page.waitForSelector('.sheet', { timeout: 3000 })
    await sleep(300)
    await page.evaluate(() => { location.hash = '#/settings' })
    await sleep(600)
    const left = await page.locator('.sheet').count()
    rec(ctx, '#/pay', 'sheet.route-close', left === 0 ? 'PASS' : 'FAIL', `sheetsAfterRoute=${left}`)
  } catch (err) {
    rec(ctx, '#/pay', 'sheet', 'FAIL', String(err).slice(0, 120))
  } finally {
    await context.close()
  }
}

// Independent browser contexts run JOBS at a time.
const JOBS = Number(args.find((a) => a.startsWith('--jobs='))?.slice(7) ?? 4)
async function runPool(tasks) {
  let i = 0
  await Promise.all(Array.from({ length: Math.min(JOBS, tasks.length) }, async () => { while (i < tasks.length) await tasks[i++]() }))
}

for (const name of browserNames) {
  const engine = ENGINES[name]
  if (!engine) { console.error('unknown browser', name); process.exit(2) }
  const browser = await engine.launch()
  const tasks = []
  for (const vp of VIEWPORTS) for (const scheme of SCHEMES) for (const variant of ['seeded', 'empty']) {
    const ctx = { browser: name, w: vp.width, h: vp.height, scheme, variant }
    const seed = SEEDS[variant]
    for (const route of ROUTES) {
      if (variant === 'empty' && route === `#/trips/${TRIP_ID}`) continue // no such trip
      tasks.push(async () => {
        const { context, page } = await newPage(browser, ctx, seed)
        try {
          await checkRoute(page, ctx, route)
        } catch (err) {
          rec(ctx, route, 'run', 'FAIL', String(err).slice(0, 120))
        } finally {
          await context.close()
        }
      })
    }
    tasks.push(() => checkNav(browser, ctx, seed))
    if (variant === 'seeded') tasks.push(() => checkBadge(browser, ctx, seed), () => checkSheet(browser, ctx, seed))
  }
  await runPool(tasks)
  await browser.close()
}

mkdirSync('.scratch', { recursive: true })
writeFileSync('.scratch/qa-layout.json', JSON.stringify(results, null, 2))
const n = (s) => results.filter((r) => r.status === s).length
console.log(`QA-LAYOUT: ${n('PASS')} pass, ${n('FAIL')} fail, ${n('SKIP')} skip`)
process.exit(n('FAIL') ? 1 : 0)
