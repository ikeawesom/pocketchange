// Owner-flow walk: node scripts/qa-walk.mjs [baseUrl=http://localhost:4173] [--browsers=webkit,chromium] [--only=3,5]
// Assumes a production preview is running. Writes screenshots to .scratch/qa-walk/ and results to .scratch/qa-walk.json.
// Screenshot names: <browser>-<scheme>-<FFSS>-<slug>.png (FF = flow, SS = shot within the flow).
import { chromium, webkit } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const base = (args.find((a) => /^https?:/.test(a)) ?? 'http://localhost:4173').replace(/\/$/, '')
const browserNames = (args.find((a) => a.startsWith('--browsers='))?.slice(11) ?? 'webkit,chromium').split(',')
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',').map(Number)
const ENGINES = { chromium, webkit }
const OUT = '.scratch/qa-walk'
mkdirSync(OUT, { recursive: true })

const SCHEMA = Number(/SCHEMA_VERSION\s*=\s*(\d+)/.exec(readFileSync('src/model/types.ts', 'utf8'))[1])
const NOW = Date.now()
const T1 = 'qa-trip-1'
const T2 = 'qa-trip-2'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const r1 = (n) => Math.round(n * 10) / 10

const common = { schema: SCHEMA, onboarding: 'done', tour: { mainPending: false, seen: ['trips', 'wallet', 'history'] }, 'tip.guide': true, home: 'SGD', currency: 'THB' }
const rates = { v: 1, base: 'SGD', fetchedAt: NOW, providerUpdatedAt: NOW, rates: { SGD: 1, THB: 26.26 } }
const trips = [
  { id: T1, name: 'Bangkok', currencies: ['THB'], createdAt: NOW - 86400000 },
  { id: T2, name: 'Phuket', currencies: ['THB'], createdAt: NOW - 172800000 },
]
const wallet = { v: 1, counts: { 100000: 1, 10000: 3, 1000: 4, 100: 5 }, updatedOn: '2026-12-20' }
const pay = (id, ago, extra = {}) => ({
  id, at: NOW - ago, tripId: T1, currency: 'THB', price: 12000, pay: 12000, changeTotal: 0,
  handOver: [{ value: 10000, count: 1 }, { value: 1000, count: 2 }], change: [], override: false,
  rate: { home: 'SGD', perHome: 26.26, asOf: NOW }, ...extra,
})
const dayAgo = (n) => { const d = new Date(NOW - n * 86400e3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const SEEDS = {
  fresh: { schema: SCHEMA },
  seeded: { ...common, trips, activeTrip: T1, 'wallet.THB': wallet, rates },
  history: {
    ...common, trips, activeTrip: T1, 'wallet.THB': wallet, rates,
    history: [pay('h1', 3600e3, { category: 'food', note: 'Pad thai' }), pay('h2', 7200e3, { category: 'transport' }), pay('h3', 90000e3)],
  },
  empty: { ...common },
  weeks: {
    ...common, trips: [{ ...trips[0], start: dayAgo(16), end: dayAgo(-3) }, trips[1]], activeTrip: T1, 'wallet.THB': wallet, rates,
    history: [pay('k1', 60e3), pay('k2', 8 * 86400e3, { price: 30000 }), pay('k3', 15 * 86400e3)],
  },
  nocurrency: { ...common, currency: undefined },
}

const results = []
const consoleErrors = []
const seedScript = (seed) =>
  `(() => { try { if (sessionStorage.getItem('qa-seeded')) return; sessionStorage.setItem('qa-seeded', '1'); const s = ${JSON.stringify(seed)}; for (const k of Object.keys(s)) localStorage.setItem('pocketchange.' + k, JSON.stringify(s[k])) } catch {} })()`

async function makeHelper(browser, bname, scheme, flowNo, seed, { blockSW = true } = {}) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: scheme, serviceWorkers: blockSW ? 'block' : 'allow', reducedMotion: 'no-preference' })
  await context.addInitScript(seedScript(seed))
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const h = { page, context, flow: flowNo, seq: 0 }
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push({ browser: bname, scheme, flow: h.flow, text: m.text().slice(0, 160) }) })
  page.on('pageerror', (e) => consoleErrors.push({ browser: bname, scheme, flow: h.flow, text: 'pageerror: ' + String(e).slice(0, 160) }))
  h.shot = async (slug, opts = {}) => {
    h.seq++
    const file = `${OUT}/${bname}-${scheme}-${String(h.flow).padStart(2, '0')}${String(h.seq).padStart(2, '0')}-${slug}.png`
    await page.screenshot({ path: file, ...opts }).catch((e) => console.log('shot failed', slug, String(e).slice(0, 80)))
  }
  h.ok = (check, cond, detail = '') => {
    const status = cond ? 'PASS' : 'FAIL'
    results.push({ browser: bname, scheme, flow: h.flow, check, status, detail })
    console.log([bname, scheme, 'F' + h.flow, check, status, detail].join(' | '))
  }
  h.skip = (check, detail) => {
    results.push({ browser: bname, scheme, flow: h.flow, check, status: 'SKIP', detail })
    console.log([bname, scheme, 'F' + h.flow, check, 'SKIP', detail].join(' | '))
  }
  // Run a step; any thrown error (missing selector, timeout) is a FAIL, not a crash.
  h.t = async (check, fn) => {
    try { await fn() } catch (e) { h.ok(check, false, 'ERROR ' + String(e.message ?? e).split('\n')[0].slice(0, 160)) }
  }
  h.open = async (hash) => {
    await page.goto(`${base}/${hash}`, { waitUntil: 'load' })
    await page.waitForSelector('.appbar, .onb', { timeout: 8000 }).catch(() => {})
    await sleep(600)
  }
  h.go = async (hash) => { await page.evaluate((x) => { location.hash = x }, hash); await sleep(700) }
  h.tab = async (label) => { await page.locator('.tabbar .tab', { hasText: label }).first().click(); await sleep(700) }
  h.key = async (digits) => { for (const d of digits) await page.locator(`.keypad button[aria-label="${d}"]`).click() }
  h.sheetGone = async (ms = 1500) => { await page.waitForSelector('.sheet', { state: 'detached', timeout: ms }); await sleep(100) }
  h.walletSum = () => page.evaluate(() => {
    const w = JSON.parse(localStorage.getItem('pocketchange.wallet.THB') ?? 'null')
    return w ? Object.entries(w.counts).reduce((s, [k, n]) => s + Number(k) * n, 0) : null
  })
  // Visible .actions rows inside `scope`, with their buttons' geometry.
  h.actions = (scope) => page.evaluate((sc) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
    const root = document.querySelector(sc)
    if (!root) return null
    const rows = [...root.querySelectorAll('.actions')].filter(vis)
    return rows.map((row) => {
      const rr = row.getBoundingClientRect()
      return {
        w: rr.width,
        buttons: [...row.querySelectorAll('button')].filter(vis).map((b) => {
          const r = b.getBoundingClientRect()
          return { text: b.textContent.trim(), left: r.left, top: r.top, width: r.width, primary: b.classList.contains('btn-primary'), danger: b.classList.contains('btn-danger') }
        }),
      }
    })
  }, scope)
  // Side-by-side rule: one row, shared top, secondary left of primary.
  h.checkRow = async (check, scope, names) => {
    const rows = await h.actions(scope)
    if (!rows) return h.ok(check, false, `scope ${scope} not found`)
    if (rows.length !== 1) return h.ok(check, false, `visible .actions rows in ${scope} = ${rows.length}`)
    const b = rows[0].buttons
    const sameTop = b.every((x) => Math.abs(x.top - b[0].top) <= 2)
    const order = b.length !== 2 || (b[0].left < b[1].left && (b[1].primary || b[1].danger))
    const nameOk = !names || names.join('|') === b.map((x) => x.text).join('|')
    h.ok(check, b.length >= 1 && sameTop && order && nameOk, `buttons=${b.map((x) => `${x.text}@${r1(x.left)},${r1(x.top)}`).join(' ')}`)
  }
  // Full-width destructive button directly below an actions row in the sheet footer.
  h.checkDanger = async (check, text) => {
    const d = await page.evaluate((t) => {
      const foot = document.querySelector('.sheet-foot')
      const btn = [...foot.querySelectorAll('button.btn-danger')].find((b) => b.textContent.includes(t))
      const row = foot.querySelector('.actions')
      if (!btn || !row) return null
      return { bw: btn.getBoundingClientRect().width, rw: row.getBoundingClientRect().width, below: btn.getBoundingClientRect().top >= row.getBoundingClientRect().bottom - 1 }
    }, text)
    h.ok(check, !!d && d.bw >= d.rw - 2 && d.below, d ? `danger w=${r1(d.bw)} row w=${r1(d.rw)} below=${d.below}` : 'danger button or actions row missing')
  }
  h.close = () => context.close()
  return h
}

// Type a price and hide the keypad (Pay screen).
async function typePrice(h, digits) {
  await h.key(digits)
  await h.page.locator('.key-hide').click()
  await sleep(700)
}

// ---------------- flows ----------------
async function flow1and2(h) {
  const { page } = h
  await h.t('onboarding', async () => {
    await h.open('#/pay')
    await page.waitForSelector('.onb')
    await sleep(500)
    await h.shot('onb-step1')
    await h.checkRow('onb1.actions-row', '.onb', ['Next'])
    await page.locator('.onb .actions .btn-primary').click(); await sleep(600)
    await h.shot('onb-step2')
    await h.checkRow('onb2.actions-row', '.onb', ['Not now', 'Create trip'])
    await page.locator('.onb input[type=text]').fill('')
    await page.locator('.onb .actions .btn-primary').click(); await sleep(500)
    await h.shot('onb-step2-error')
    const err = await page.evaluate(() => {
      const e = document.querySelector('.onb .field-error')
      return { has: !!e, svg: !!e?.querySelector('svg'), invalid: document.querySelector('.onb input[type=text]')?.getAttribute('aria-invalid') }
    })
    h.ok('onb2.field-error', err.has && err.svg && err.invalid === 'true', JSON.stringify(err))
    await page.locator('.onb input[type=text]').fill('Bangkok')
    await page.locator('.onb .actions .btn-primary').click(); await sleep(700)
    await h.shot('onb-step3')
    await h.checkRow('onb3.actions-row', '.onb', ['Not now', 'Save cash'])
    await page.locator('.onb .actions .btn:not(.btn-primary)').click(); await sleep(700)
    await h.shot('onb-step4')
    await h.checkRow('onb4.actions-row', '.onb', ['Start'])
    await page.locator('.onb .actions .btn-primary').click()
    await page.waitForSelector('.onb', { state: 'detached' })
    h.ok('onb.finished', true)
  })
  h.flow = 2
  h.seq = 0
  await h.t('tour', async () => {
    await page.waitForSelector('.tour-card', { timeout: 6000 })
    const titles = []
    let i = 0
    for (; i < 12; i++) {
      await sleep(500)
      const title = (await page.locator('.tour-title').first().textContent().catch(() => null))?.trim()
      if (!title) break
      titles.push(title)
      await h.shot(`tour-${String(i + 1).padStart(2, '0')}`)
      await page.locator('.tour-card [data-primary]').click()
      await sleep(400)
      if (!(await page.locator('.tour-card').count())) break
    }
    if (await page.locator('.tour-card').count()) await page.locator('.tour-card .btn-ghost').first().click()
    await sleep(500)
    h.ok('tour.completed', titles.length >= 2 && (await page.locator('.tour-card').count()) === 0, `steps=${titles.length}: ${titles.join(' > ')}`)
    await h.tab('Settings')
    await h.go('#/settings/appearance')
    await h.shot('settings-appearance')
    await page.locator('.set-link', { hasText: 'Replay tour' }).click()
    await page.waitForSelector('.tour-card', { timeout: 6000 })
    await sleep(500)
    await h.shot('tour-replay')
    h.ok('tour.replay-shows', true, 'hash=' + (await page.evaluate(() => location.hash)))
    await page.locator('.tour-card .btn-ghost').first().click().catch(() => {})
  })
}

async function flow3(h) {
  const { page } = h
  await h.open('#/pay')
  await h.shot('pay-empty')
  await h.t('pay.appbar', async () => {
    const m = await page.evaluate(() => {
      const x = (s) => document.querySelector(s)?.getBoundingClientRect()
      const title = [...document.querySelectorAll('.appbar-title')].map((e) => e.textContent.trim())
      return { title, sw: x('.trip-switch'), cur: x('.currency-btn'), guide: x('[aria-label="Notes and coins guide"]') }
    })
    h.ok('pay.no-title-Pay', !m.title.includes('Pay'), `titles=${JSON.stringify(m.title)}`)
    h.ok('pay.bar-layout', !!(m.sw && m.cur && m.guide) && m.sw.left < 40 && m.sw.right < m.cur.left && m.cur.left > 187 && m.guide.left >= m.cur.right - 1,
      m.sw ? `switch x=${r1(m.sw.left)}-${r1(m.sw.right)} currency x=${r1(m.cur?.left)}-${r1(m.cur?.right)} guide x=${r1(m.guide?.left)}` : 'trip-switch missing')
  })
  await h.t('pay.trip-picker', async () => {
    const before = (await page.locator('.trip-switch-name').textContent()).trim()
    await page.locator('.trip-switch').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('trip-picker')
    await page.locator('.trip-pick-row', { hasText: 'Phuket' }).click(); await sleep(700)
    const after = (await page.locator('.trip-switch-name').textContent()).trim()
    h.ok('pay.picker-switches', before !== after && after === 'Phuket', `${before} -> ${after}`)
  })
  await h.t('pay.currency-sheet', async () => {
    await page.locator('.currency-btn').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('currency-sheet')
    await page.keyboard.press('Escape'); await h.sheetGone()
  })
  await h.t('pay.guide', async () => {
    await page.locator('[aria-label="Notes and coins guide"]').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('guide-top')
    const g = await page.evaluate(() => {
      const fp = [...document.querySelectorAll('.sheet .fineprint')].find((e) => /plastic/i.test(e.textContent))
      if (!fp) return null
      let inCard = false
      for (let e = fp.parentElement; e && !e.classList.contains('sheet-body'); e = e.parentElement) if (/card|tray|guide-item/.test(e.className)) inCard = true
      return { inCard }
    })
    h.ok('guide.hint-fineprint', !!g && !g.inCard, g ? `inCard=${g.inCard}` : 'no .fineprint with the note-format hint (plastic)')
    await page.keyboard.press('Escape'); await h.sheetGone()
  })
  await h.t('pay.spacing', async () => {
    await typePrice(h, '1235')
    await h.shot('pay-priced')
    const gap = () => page.evaluate(() => {
      const top = document.querySelector('.pay-top').getBoundingClientRect().bottom
      const tray = document.querySelector('.tray').getBoundingClientRect().top
      return { top, tray }
    })
    let g = await gap()
    h.ok('pay.gap-under-rates', g.tray >= g.top + 8, `pay-top bottom=${r1(g.top)} tray top=${r1(g.tray)} gap=${r1(g.tray - g.top)}`)
    await page.evaluate(() => { const m = document.querySelector('.main'); m.scrollTop = m.scrollHeight })
    await sleep(300)
    await h.shot('pay-priced-scrolled')
    g = await gap()
    h.ok('pay.gap-after-scroll', g.tray >= g.top + 8, `pay-top bottom=${r1(g.top)} tray top=${r1(g.tray)} gap=${r1(g.tray - g.top)}`)
  })
}

async function paidOnce(h, price, category) {
  const { page } = h
  await typePrice(h, price)
  await page.locator('.pay-bar-paid').click(); await page.waitForSelector('.sheet'); await sleep(500)
  if (category) await page.locator('.paid-cat', { hasText: category }).click()
  await h.shot(category ? 'paid-sheet-category' : 'paid-sheet')
  await h.checkRow(`paid.actions${category ? '-cat' : ''}`, '.sheet-foot', ['Cancel', 'Confirm'])
  await page.locator('.sheet-foot .btn-primary').click()
  await page.waitForSelector('.paid-stamp', { timeout: 3000 }); await sleep(350)
  await h.shot(category ? 'paid-stamp-category' : 'paid-stamp')
  await h.sheetGone(5000)
  await sleep(400)
}

async function flow4(h) {
  const { page } = h
  await h.open('#/pay')
  await h.t('paid.no-category', () => paidOnce(h, '35', null))
  await h.t('paid.with-category', () => paidOnce(h, '35', 'Food'))
  await h.t('paid.history', async () => {
    await h.tab('Wallet')
    await h.go('#/wallet/history')
    await h.shot('history-after-paid')
    const titles = await page.locator('.tl-title').allTextContents()
    h.ok('paid.history-entries', titles.length === 2 && titles.includes('Food') && titles.includes('Other'), `rows=${JSON.stringify(titles)}`)
  })
}

async function flow5(h) {
  const { page } = h
  await h.open('#/pay')
  let s0 = null
  await h.t('trips.make-payment', async () => {
    s0 = await h.walletSum()
    await typePrice(h, '35')
    await page.locator('.pay-bar-paid').click(); await page.waitForSelector('.sheet'); await sleep(400)
    await page.locator('.sheet-foot .btn-primary').click()
    await h.sheetGone(5000); await sleep(300)
    const s1 = await h.walletSum()
    h.ok('trips.wallet-debited', s0 !== null && s1 < s0, `wallet ${s0} -> ${s1}`)
  })
  await h.t('trips.list+detail', async () => {
    await h.tab('Trips')
    await h.shot('trips-list')
    await page.locator('.trips-hero .trips-open').click(); await sleep(800)
    await h.shot('trip-detail')
    await page.evaluate(() => { const m = document.querySelector('.main'); m.scrollTop = m.scrollHeight })
    await sleep(300)
    await h.shot('trip-detail-bottom')
    await page.evaluate(() => { document.querySelector('.main').scrollTop = 0 })
  })
  await h.t('trips.payment-sheet', async () => {
    await page.locator('.tl-row').first().click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('payment-sheet')
    await h.checkRow('payment.actions', '.sheet-foot', ['Cancel', 'Save'])
    await h.checkDanger('payment.danger-full-width', 'Remove payment')
    await page.locator('.sheet input[type=text]').fill('Mango sticky rice')
    await page.locator('.sheet-foot .btn-primary').click(); await h.sheetGone()
    await sleep(300)
    const titles = await page.locator('.tl-title').allTextContents()
    h.ok('payment.note-saved', titles.includes('Mango sticky rice'), `rows=${JSON.stringify(titles)}`)
    await page.locator('.tl-row').first().click(); await page.waitForSelector('.sheet'); await sleep(500)
    await page.locator('.sheet-foot .btn-danger').click(); await sleep(400)
    await h.shot('payment-remove-confirm')
    await h.checkRow('payment.confirm-actions', '.dialog', ['Keep', 'Remove'])
    await page.locator('.dialog .btn-danger').click(); await h.sheetGone(); await sleep(500)
    await h.shot('payment-removed')
    const s2 = await h.walletSum()
    h.ok('payment.wallet-restored', s0 !== null && s2 === s0, `wallet before=${s0} after remove=${s2}`)
    h.ok('payment.row-gone', (await page.locator('.tl-row').count()) === 0)
  })
  await h.t('trips.radio', async () => {
    await page.locator('[aria-label="Back"]').click(); await sleep(800)
    const rowName = (await page.locator('.trips-row-name').first().textContent()).trim()
    const heroBefore = (await page.locator('.trips-hero-name').textContent()).trim()
    await page.locator('.trips-row .trips-radio').first().click(); await sleep(800)
    await h.shot('trips-radio-switched')
    const heroAfter = (await page.locator('.trips-hero-name').textContent()).trim()
    h.ok('trips.radio-switches-hero', heroBefore !== heroAfter && heroAfter === rowName, `hero ${heroBefore} -> ${heroAfter} (row was ${rowName})`)
  })
  await h.t('trips.new-trip', async () => {
    await page.locator('[aria-label="New trip"]').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('new-trip-sheet')
    await h.checkRow('newtrip.actions', '.sheet-foot', ['Create'])
    const errState = () => page.evaluate(() => ({ has: !!document.querySelector('.sheet .field-error'), svg: !!document.querySelector('.sheet .field-error svg'), inv: document.querySelector('.sheet input[type=text]')?.getAttribute('aria-invalid') }))
    // Empty name: the input is `required`, so the browser's native bubble may pre-empt the app's FieldError.
    await page.locator('.sheet input[type=text]').fill('')
    await page.locator('.sheet-foot button[type=submit]').click(); await sleep(500)
    await h.shot('new-trip-empty-name')
    const e0 = await errState()
    h.ok('newtrip.empty-name-field-error', e0.has && e0.svg && e0.inv === 'true', JSON.stringify(e0) + ' (native required bubble pre-empts the callout if has=false)')
    await page.locator('.sheet input[type=text]').fill('   ')
    await page.locator('.sheet-foot button[type=submit]').click(); await sleep(500)
    await h.shot('new-trip-error')
    const e = await errState()
    h.ok('newtrip.blank-name-field-error', e.has && e.svg && e.inv === 'true', JSON.stringify(e))
    await page.locator('.sheet input[type=text]').fill('Kyoto')
    await page.locator('.sheet-foot button[type=submit]').click(); await sleep(1000)
    await h.shot('new-trip-created')
    h.ok('newtrip.created', /#\/trips\/.+/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash))
  })
}

async function flow6(h) {
  const { page } = h
  await h.open('#/wallet/holding')
  await h.shot('holding')
  await h.t('wallet.edit-sheet', async () => {
    await page.locator('[aria-label="Edit THB"]').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('edit-wallet')
    await h.checkRow('edit.actions', '.sheet-foot', ['Cancel', 'Save'])
    await h.checkDanger('edit.danger-full-width', 'Stop tracking')
    const ok = await page.evaluate(() => { const r = document.querySelector('.sheet').getBoundingClientRect(); return document.elementFromPoint(5, Math.max(2, r.top / 2))?.classList.contains('sheet-backdrop') })
    if (!ok) throw new Error('backdrop not hittable above sheet')
    await page.mouse.click(5, 40)
    await sleep(50)
    const at50 = await page.locator('.sheet').count()
    await sleep(550)
    const at600 = await page.locator('.sheet').count()
    h.ok('sheet.exit-anim', at50 >= 1 && at600 === 0, `at50ms=${at50} at600ms=${at600}`)
  })
  await h.t('wallet.topup', async () => {
    await page.locator('[aria-label="Top up THB"]').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('topup')
    await h.checkRow('topup.actions', '.sheet-foot', ['Cancel', 'Save'])
    await page.keyboard.press('Escape'); await h.sheetGone()
  })
  await h.t('wallet.history', async () => {
    await h.go('#/wallet/history')
    await h.shot('history')
    await page.locator('[data-tour="history-filter"]').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('history-filter-sheet')
    await page.locator('.sheet .trip-pick-row', { hasText: 'Phuket' }).click(); await h.sheetGone(); await sleep(400)
    await h.shot('history-filter-none')
    const n = await page.locator('.empty').count()
    h.ok('history.one-empty-filtered', n === 1, `.empty count=${n}`)
  })
}

async function flow6b(h) {
  const { page } = h
  await h.open('#/wallet/holding')
  await h.shot('holding-empty')
  h.ok('holding.one-empty', (await page.locator('.empty').count()) === 1 && (await page.locator('.wl-card').count()) === 0,
    `.empty=${await page.locator('.empty').count()} .wl-card=${await page.locator('.wl-card').count()}`)
  await h.go('#/wallet/history')
  await h.shot('history-empty')
  h.ok('history.one-empty', (await page.locator('.empty').count()) === 1 && (await page.locator('.wl-card').count()) === 0,
    `.empty=${await page.locator('.empty').count()} .wl-card=${await page.locator('.wl-card').count()}`)
}

async function flow7(h) {
  const { page } = h
  for (const [slug, hash] of [['root', '#/settings'], ['currency', '#/settings/currency'], ['appearance', '#/settings/appearance'], ['data', '#/settings/data']]) {
    await h.open(hash)
    await h.shot('settings-' + slug)
    if (slug === 'currency') {
      await h.t('settings.bad-rate', async () => {
        await page.locator('input[placeholder="e.g. 26.1"]').fill('abc'); await sleep(500)
        await h.shot('settings-currency-error')
        const e = await page.evaluate(() => ({ has: !!document.querySelector('.field-error'), svg: !!document.querySelector('.field-error svg'), inv: document.querySelector('input[placeholder="e.g. 26.1"]')?.getAttribute('aria-invalid') }))
        h.ok('settings.rate-field-error', e.has && e.svg && e.inv === 'true', JSON.stringify(e))
      })
    }
    if (slug === 'data') {
      await h.t('settings.clear-confirm', async () => {
        await page.locator('.set-link-danger').click(); await sleep(500)
        await h.shot('settings-clear-confirm')
        const rows = await h.actions('.dialog')
        h.ok('clear.confirm-actions', !!rows && rows.length === 1 && rows[0].buttons.some((b) => b.danger) && rows[0].buttons.length === 2 && rows[0].buttons[0].left < rows[0].buttons[1].left,
          JSON.stringify(rows?.[0]?.buttons.map((b) => b.text)))
        await page.locator('.dialog .actions .btn:not(.btn-danger)').click(); await sleep(500)
        h.ok('clear.cancelled', (await page.locator('.dialog').count()) === 0)
      })
    }
  }
}

async function flow8(h) {
  const { page } = h
  await h.open('#/settings')
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('pc:tour', { detail: 'reset' })))
  await page.waitForSelector('.confirm-pop', { timeout: 3000 })
  await sleep(500)
  await h.shot('badge-visible')
  // Taps outside the card must reach the page.
  const through = await page.evaluate(() => !document.elementFromPoint(20, 300)?.closest('.confirm-pop-wrap'))
  h.ok('badge.does-not-block', through)
  const t0 = Date.now()
  let leaving = false
  while (Date.now() - t0 < 4000) {
    if (await page.locator('.confirm-pop.is-leaving').count()) { leaving = true; break }
    await sleep(20)
  }
  h.ok('badge.animates-out', leaving, `after ${Date.now() - t0}ms`)
  await page.waitForSelector('.confirm-pop', { state: 'detached', timeout: 2500 })
  h.ok('badge.gone', true)
}

async function flow9(h) {
  const { page, context } = h
  await h.open('#/pay')
  const controlled = () => page.evaluate(() => !!navigator.serviceWorker?.controller)
  await page.evaluate(() => navigator.serviceWorker.ready).catch(() => {})
  let ctl = false
  for (let i = 0; i < 30 && !(ctl = await controlled()); i++) await sleep(300)
  if (!ctl) {
    await page.reload({ waitUntil: 'load' }) // first load is uncontrolled unless the SW claims clients
    for (let i = 0; i < 30 && !(ctl = await controlled()); i++) await sleep(300)
  }
  h.ok('offline.sw-controlling', ctl)
  if (!ctl) return
  await sleep(1500) // let precache settle
  await context.setOffline(true)
  await page.reload({ waitUntil: 'load' })
  await page.waitForSelector('.appbar', { timeout: 8000 })
  h.ok('offline.renders', true)
  await h.key('12')
  const price = await page.locator('.price, .pay-top').first().textContent()
  await h.shot('offline-typed')
  h.ok('offline.typing', /12/.test(price ?? ''), `pay-top text=${(price ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)}`)
  await context.setOffline(false)
}

// W plan (QA round 5): toast at top, shared trip switcher in History, trip name placeholder, dashboard card, chart frame, local spend.
async function flow10(h) {
  const { page } = h
  await h.open('#/wallet/history')
  await h.t('w.history-switcher', async () => {
    const btn = page.locator('[data-tour="history-filter"]')
    h.ok('w.history-trigger-is-trip-switch', await btn.evaluate((b) => b.classList.contains('trip-switch')))
    await btn.click(); await page.waitForSelector('.sheet'); await sleep(500)
    await h.shot('w-history-sheet')
    const rows = await page.locator('.sheet .trip-pick-row[role=radio]').count()
    h.ok('w.history-sheet-radio-rows', rows === 4, `rows=${rows} (All trips + No trip + 2 trips)`)
    await page.locator('.sheet .trip-pick-row', { hasText: 'Phuket' }).click(); await h.sheetGone(); await sleep(300)
    const active = await page.evaluate(() => JSON.parse(localStorage.getItem('pocketchange.activeTrip') ?? 'null'))
    h.ok('w.history-filter-keeps-active-trip', active === 'qa-trip-1', `activeTrip=${active}`)
  })
  await h.t('w.badge-after-remove', async () => {
    await h.open('#/trips/qa-trip-1')
    await page.locator('.tl-row').first().click(); await page.waitForSelector('.sheet'); await sleep(500)
    await page.locator('.sheet-foot .btn-danger').click(); await sleep(400)
    await page.locator('.dialog .btn-danger').click()
    await page.waitForSelector('.confirm-pop', { timeout: 3000 })
    await sleep(400)
    await h.shot('w-badge')
    await page.locator('.confirm-pop').click(); await sleep(500)
    h.ok('w.badge-tap-dismiss', (await page.locator('.confirm-pop').count()) === 0)
  })
  await h.t('w.dashboard-card', async () => {
    await h.open('#/trips/qa-trip-1')
    await h.shot('w-detail-active')
    const c = await page.evaluate(() => {
      const card = document.querySelector('.trips-summary')
      const cap = card.querySelector('.trips-caps')
      const meta = card.querySelector('.trips-meta, .trips-pills')
      const local = card.querySelector('.trips-local')
      return { cap: cap?.textContent.trim(), capH: cap?.getBoundingClientRect().height, gap: meta ? meta.getBoundingClientRect().top - cap.getBoundingClientRect().bottom : null, local: local?.textContent.trim() ?? null, radioPos: getComputedStyle(card.querySelector('.trips-radio').parentElement).position }
    })
    h.ok('w.card-label-active', c.cap === 'Active trip', JSON.stringify(c))
    h.ok('w.card-row-compact', c.capH <= 30 && (c.gap === null || c.gap <= 16) && c.radioPos === 'absolute', JSON.stringify(c))
    h.ok('w.card-local-spend', !!c.local && /THB|฿/.test(c.local), `local=${c.local}`)
    const ch = await page.evaluate(() => ({ panel: !!document.querySelector('.ts-panel'), grid: document.querySelectorAll('.ts-grid, .ts-base').length, hits: [...document.querySelectorAll('.ts-hit')].map((r) => r.getBoundingClientRect()), svgW: document.querySelector('.ts-chart')?.getBoundingClientRect().width }))
    h.ok('w.chart-frame', ch.panel && ch.grid >= 3, `panel=${ch.panel} grid=${ch.grid}`)
    h.ok('w.chart-has-slots', ch.hits.length >= 1, `slots=${ch.hits.length}`)
    h.ok('w.chart-hit-44', ch.hits.every((r) => r.height >= 44), `minH=${Math.min(...ch.hits.map((r) => r.height))}`)
    h.ok('w.chart-fills-width', ch.svgW >= 280, `svgW=${ch.svgW}`)
    await h.open('#/trips/qa-trip-2')
    await h.shot('w-detail-idle')
    const cap2 = (await page.locator('.trips-summary .trips-caps').textContent()).trim()
    h.ok('w.card-label-idle', cap2 === 'Set as active trip', `cap=${cap2}`)
  })
  await h.t('w.new-trip-placeholder', async () => {
    await h.open('#/trips')
    await page.locator('[aria-label="New trip"]').click(); await page.waitForSelector('.sheet'); await sleep(500)
    const inp = await page.locator('.sheet input[type=text]').evaluate((i) => ({ v: i.value, ph: i.placeholder }))
    h.ok('w.trip-name-placeholder', inp.v === '' && inp.ph.length > 0, JSON.stringify(inp))
  })
}

// X plan (QA round 6): start currency, keypad arrow, PAID + confetti, trip glide, weekly chart, dialogs, rate card.
async function flow11(h) {
  const { page } = h
  await h.open('#/pay')
  await h.t('x.keypad-arrow', async () => {
    const g = await page.evaluate(() => {
      const q = (s) => document.querySelector(s)?.getBoundingClientRect()
      const k = q('.keypad .key'), last = [...document.querySelectorAll('.keypad .key')][2].getBoundingClientRect(), a = q('.key-hide')
      const range = document.createRange(); range.selectNodeContents(document.querySelector('.price'))
      const price = range.getBoundingClientRect(), bar = q('.appbar'), rate = q('.rates-line')
      return { done: document.querySelectorAll('.key-done').length, aw: a.width, ah: a.height, above: a.bottom <= k.top + 1, right: Math.abs(a.right - last.right), over: price.top - bar.bottom, under: rate.top - price.bottom, dis: document.querySelector('.key-hide').disabled }
    })
    h.ok('x.no-done-key', g.done === 0)
    h.ok('x.arrow-44-right-above', g.aw >= 44 && g.ah >= 44 && g.above && g.right <= 8, JSON.stringify(g))
    h.ok('x.amount-spacing', g.over >= 14 && g.under >= 8, `above=${r1(g.over)} below=${r1(g.under)}`)
    h.ok('x.arrow-disabled-empty', g.dis)
  })
  await h.t('x.paid', async () => {
    await typePrice(h, '35')
    await page.locator('.pay-bar-paid').click(); await page.waitForSelector('.sheet'); await sleep(400)
    await page.locator('.sheet-foot .btn-primary').click()
    await page.waitForSelector('.paid-stamp', { timeout: 3000 }); await sleep(450)
    await h.shot('x-paid-confetti')
    const c = await page.evaluate(() => {
      const cv = [...document.querySelectorAll('canvas')].pop()
      const w = document.querySelector('.paid-stamp-wrap').getBoundingClientRect()
      if (!cv) return null
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
      let n = 0
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++
      return { painted: n, w: w.width, h: w.height, top: w.top, vw: innerWidth, vh: innerHeight }
    })
    h.ok('x.confetti-painted', !!c && c.painted > 200, JSON.stringify(c))
    h.ok('x.stamp-covers-screen', !!c && c.w >= c.vw && c.h >= c.vh && c.top <= 0, JSON.stringify(c))
    await page.mouse.click(187, 300)
    await h.sheetGone(900)
    await sleep(1500)
    const n = await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('pocketchange.history')); return { len: x.length, cat: x[0].category } })
    h.ok('x.tap-skips-once', n.len === 4, JSON.stringify(n))
    h.ok('x.default-category-other', n.cat === 'other', JSON.stringify(n))
  })
  await h.t('x.weeks', async () => {
    await h.open('#/trips/qa-trip-1')
    await h.shot('x-week-current')
    const read = () => page.evaluate(() => {
      const svg = document.querySelector('.ts-chart').getBoundingClientRect()
      return { letters: [...document.querySelectorAll('.ts-axis')].map((e) => e.textContent.trim()).join(' '), readout: document.querySelector('.ts-readout')?.textContent, w: svg.width, right: svg.right, sw: document.querySelector('.main').scrollWidth - document.querySelector('.main').clientWidth, hits: document.querySelectorAll('.ts-hit').length }
    })
    const a = await read()
    h.ok('x.week-letters', /M.*T.*W.*T.*F.*S.*S/.test(a.letters), a.letters)
    h.ok('x.week-no-scroll', a.sw <= 0 && a.right <= 375, JSON.stringify(a))
    const prev = page.locator('[aria-label="Previous week"]'), next = page.locator('[aria-label="Next week"]')
    let back = 0
    while (!(await prev.isDisabled()) && back < 10) { await prev.click(); await sleep(150); back++ }
    const first = await read()
    await h.shot('x-week-first')
    h.ok('x.week-prev-stops', back >= 2 && back <= 3, `clicks=${back} ${first.letters}`)
    h.ok('x.week-first-dimmed', first.hits <= 7, `tappable=${first.hits}`)
    let fwd = 0
    while (!(await next.isDisabled()) && fwd < 10) { await next.click(); await sleep(150); fwd++ }
    h.ok('x.week-next-stops', fwd >= back && fwd <= back + 1, `clicks=${fwd}`)
  })
  await h.t('x.dialog-over-sheet', async () => {
    await page.locator('.tl-row').first().click(); await page.waitForSelector('.sheet'); await sleep(500)
    await page.locator('.sheet-foot .btn-danger').click(); await sleep(400)
    await h.shot('x-dialog-over-sheet')
    const f = await page.evaluate(() => document.activeElement?.textContent.trim())
    h.ok('x.dialog-focus-cancel', f === 'Keep', `focus=${f}`)
    await page.keyboard.press('Escape'); await sleep(500)
    h.ok('x.esc-closes-only-dialog', (await page.locator('.dialog').count()) === 0 && (await page.locator('.sheet').count()) === 1)
    await page.keyboard.press('Escape'); await h.sheetGone()
  })
  await h.t('x.trip-glide', async () => {
    await h.open('#/trips')
    await h.shot('x-trips-list')
    const hero = () => page.evaluate(() => {
      const e = document.querySelector('.trips-hero')
      return { name: e.querySelector('.trips-hero-name').textContent, top: e.getBoundingClientRect().top, moving: e.getAnimations().length, bar: !!document.elementFromPoint(187, 20)?.closest('.appbar') }
    })
    await page.locator('.trips-row .trips-radio').first().evaluate((b) => b.click())
    await sleep(60)
    const mid = await hero()
    await h.shot('x-trip-glide-mid')
    await sleep(900)
    const end = await hero()
    h.ok('x.trip-glide-runs', mid.name === end.name && mid.moving > 0 && mid.top > end.top + 1 && mid.bar, `mid=${JSON.stringify(mid)} end=${JSON.stringify(end)}`)
    h.ok('x.trip-glide-settles', end.moving === 0)
  })
  await h.t('x.delete-trip', async () => {
    await h.open('#/trips/qa-trip-2')
    await page.locator('[aria-label="Delete trip"]').click(); await sleep(400)
    await h.shot('x-delete-trip')
    await h.checkRow('x.delete-trip-dialog', '.dialog', ['Cancel', 'Delete trip'])
    await page.locator('.dialog .btn-danger').click(); await sleep(900)
    h.ok('x.trip-deleted', (await page.evaluate(() => location.hash)) === '#/trips' && (await page.evaluate(() => JSON.parse(localStorage.getItem('pocketchange.trips')).length)) === 1)
  })
  await h.t('x.stop-tracking', async () => {
    await h.open('#/wallet/holding')
    await page.locator('[aria-label="Edit THB"]').click(); await page.waitForSelector('.sheet'); await sleep(500)
    await page.locator('.sheet-foot .btn-danger').click(); await sleep(400)
    await h.checkRow('x.stop-dialog', '.dialog', ['Keep it', 'Stop tracking'])
    await page.locator('.dialog .btn-danger').click(); await h.sheetGone(); await sleep(200)
    h.ok('x.stopped', (await h.walletSum()) === null)
  })
  await h.t('x.rate-card', async () => {
    await h.open('#/settings/currency')
    const back = page.locator('button', { hasText: 'Switch back to live rate' })
    h.ok('x.no-live-button-when-live', (await back.count()) === 0)
    const b = await page.locator('button', { hasText: 'Refresh rates' }).evaluate((e) => { const c = getComputedStyle(e); return { bw: parseFloat(c.borderTopWidth), svg: !!e.querySelector('svg'), h: e.getBoundingClientRect().height } })
    h.ok('x.refresh-looks-like-button', b.bw >= 1 && b.svg && b.h >= 44, JSON.stringify(b))
    await page.locator('input[placeholder="e.g. 26.1"]').fill('25')
    await page.locator('button', { hasText: 'Save rate' }).click(); await sleep(1900)
    await h.shot('x-rate-manual')
    h.ok('x.live-button-when-manual', (await back.count()) === 1)
    await back.click(); await sleep(400)
    h.ok('x.live-restored', (await back.count()) === 0)
  })
}

async function flow12(h) {
  const { page } = h
  await h.open('#/pay')
  const code = (await page.locator('.currency-code').textContent()).trim()
  h.ok('x.pay-starts-at-home', code === 'SGD', `code=${code}`)
}

async function flow13(h) {
  const { page } = h
  await h.t('x.onboarding-cash-currency', async () => {
    await h.open('#/pay')
    await page.locator('.onb .actions .btn-primary').click(); await sleep(400)
    await page.locator('.onb .actions .btn:not(.btn-primary)').click(); await sleep(400)
    const start = await page.locator('.onb select').inputValue()
    await page.locator('.onb select').selectOption('JPY'); await sleep(200)
    await page.locator('.onb .step-btn:not(:disabled)').last().click(); await sleep(200)
    await h.shot('x-onb-cash')
    await page.locator('.onb .actions .btn-primary').click(); await sleep(400)
    await page.locator('.onb .actions .btn-primary').click(); await page.waitForSelector('.onb', { state: 'detached' }); await sleep(400)
    const code = (await page.locator('.currency-code').textContent()).trim()
    h.ok('x.pay-starts-at-cash-currency', start === 'SGD' && code === 'JPY', `step3 default=${start} pay=${code}`)
  })
}

const FLOWS = [
  { n: 1, seed: 'fresh', fn: flow1and2 },
  { n: 3, seed: 'seeded', fn: flow3 },
  { n: 4, seed: 'seeded', fn: flow4 },
  { n: 5, seed: 'seeded', fn: flow5 },
  { n: 6, seed: 'history', fn: flow6 },
  { n: 6, seed: 'empty', fn: flow6b },
  { n: 7, seed: 'seeded', fn: flow7 },
  { n: 8, seed: 'seeded', fn: flow8 },
  { n: 9, seed: 'seeded', fn: flow9, chromiumOnly: true, sw: true },
  { n: 10, seed: 'history', fn: flow10 },
  { n: 11, seed: 'weeks', fn: flow11 },
  { n: 12, seed: 'nocurrency', fn: flow12 },
  { n: 13, seed: 'fresh', fn: flow13 },
]

// Independent browser contexts run JOBS at a time.
const JOBS = Number(args.find((a) => a.startsWith('--jobs='))?.slice(7) ?? 4)
async function runPool(tasks) {
  let i = 0
  await Promise.all(Array.from({ length: Math.min(JOBS, tasks.length) }, async () => { while (i < tasks.length) await tasks[i++]() }))
}

for (const bname of browserNames) {
  const engine = ENGINES[bname]
  if (!engine) { console.error('unknown browser', bname); process.exit(2) }
  const browser = await engine.launch()
  const tasks = []
  for (const scheme of ['light', 'dark']) {
    for (const f of FLOWS) {
      if (only && !only.includes(f.n)) continue
      if (f.chromiumOnly && bname !== 'chromium') continue
      tasks.push(async () => {
        const h = await makeHelper(browser, bname, scheme, f.n, SEEDS[f.seed], { blockSW: !f.sw })
        try { await f.fn(h) } catch (e) { h.ok('flow-crash', false, String(e.message ?? e).split('\n')[0].slice(0, 160)); await h.shot('crash') }
        finally { await h.close() }
      })
    }
  }
  await runPool(tasks)
  await browser.close()
}

const n = (s, b) => results.filter((r) => r.status === s && (!b || r.browser === b)).length
const uniqErr = [...new Map(consoleErrors.map((e) => [`${e.browser}|${e.text}`, e])).values()]
mkdirSync('.scratch', { recursive: true })
writeFileSync('.scratch/qa-walk.json', JSON.stringify({ results, consoleErrors: uniqErr }, null, 2))
console.log('\nFAILS:')
for (const r of results.filter((x) => x.status === 'FAIL')) console.log(`  ${r.browser} ${r.scheme} F${r.flow} ${r.check}: ${r.detail}`)
console.log('\nCONSOLE ERRORS:', uniqErr.length ? '' : 'none')
for (const e of uniqErr) console.log(`  ${e.browser} ${e.scheme} F${e.flow}: ${e.text}`)
for (const b of browserNames) console.log(`${b}: ${n('PASS', b)} pass, ${n('FAIL', b)} fail, ${n('SKIP', b)} skip`)
console.log(`QA-WALK: ${n('PASS')} pass, ${n('FAIL')} fail, ${n('SKIP')} skip`)
process.exit(n('FAIL') ? 1 : 0)
