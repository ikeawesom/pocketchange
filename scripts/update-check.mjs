// Deploy simulation: node scripts/update-check.mjs [oldDist=dist]
// Installs an old build, "deploys" dist/ under a new entry name, and checks how installed apps move over.
// Run `npm run build` first. Pass another build as oldDist to test an upgrade from it. Starts its own server.
import { chromium } from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const oldDir = process.argv[2] ?? 'dist'
const upgrade = oldDir !== 'dist' // an older build has no Refresh bar yet
const read = (dir, p) => fs.readFileSync(path.join(dir, p))
const entry = /assets\/index-[\w-]+\.js/.exec(read('dist', 'index.html').toString())[0]
const NEW = 'assets/index-NEWBUILD.js'
const headers = Object.fromEntries(
  JSON.parse(read('.', 'vercel.json')).headers.find((h) => h.source === '/(.*)').headers.map((h) => [h.key, h.value]),
)
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }

let fresh = false
const server = http.createServer((req, res) => {
  let p = new URL(req.url, 'http://x').pathname.slice(1) || 'index.html'
  const send = (body) => {
    res.writeHead(200, { ...headers, 'content-type': types[path.extname(p)] ?? 'text/plain', 'cache-control': 'no-cache' })
    res.end(body)
  }
  const dir = fresh ? 'dist' : oldDir
  if (fresh && p === NEW) return send(read(dir, entry))
  if (!fs.existsSync(path.join(dir, p)) || (fresh && p === entry)) return res.writeHead(404).end()
  const body = read(dir, p)
  if (!fresh || !['index.html', 'sw.js'].includes(p)) return send(body)
  const text = body.toString().replaceAll(entry, NEW)
  send(p === 'sw.js' ? text.replace(/(url:"index\.html",revision:"|revision:")([0-9a-f]+)("(?:,url:"index\.html")?)/g, (m, a, _r, c) => (m.includes('index.html') ? `${a}new${c}` : m)) : text)
})
await new Promise((r) => server.listen(0, r))
const url = `http://localhost:${server.address().port}/`

let failed = 0
const ok = (cond, msg) => {
  console.log(`${cond ? 'PASS' : 'FAIL'} | ${msg}`)
  if (!cond) failed++
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await chromium.launch()
const errors = []

/** A profile with the old build installed and settled. */
async function installed() {
  fresh = false
  const context = await browser.newContext({ viewport: { width: 375, height: 667 } })
  await context.route('https://open.er-api.com/**', (r) => r.abort())
  await context.addInitScript(() => {
    window.__skew = 0
    const now = Date.now
    Date.now = () => now() + window.__skew
    for (const [k, v] of Object.entries({ schema: 2, onboarding: 'done', tour: { mainPending: false, seen: ['trips', 'wallet', 'history'] }, home: 'SGD', currency: 'THB' }))
      localStorage.setItem(`pocketchange.${k}`, JSON.stringify(v))
  })
  context.launch = async () => {
    const page = await context.newPage()
    page.loads = 0
    page.on('load', () => page.loads++)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && !/er-api|ERR_FAILED|ERR_INTERNET/.test(m.text() + m.location().url) && errors.push(m.text()))
    await page.goto(url)
    await page.waitForSelector('.appbar')
    return page
  }
  const page = await context.launch()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await wait(2000)
  await page.reload()
  await wait(4000) // let the reload's own delayed update check finish before the deploy
  return { context, page }
}
const isNew = (page) => page.evaluate((n) => document.querySelector('script[type=module]').src.endsWith(n), NEW)
const bar = (page) => page.locator('.upd-bar')
const barShows = (page) => bar(page).waitFor({ timeout: 10000 }).then(() => true, () => false)

const scenarios = {
  async launch() {
    const { context, page } = await installed()
    await page.close()
    fresh = true
    const p = await context.launch()
    if (upgrade) {
      await wait(4000)
      await p.close()
      const q = await context.launch()
      ok(await isNew(q), 'upgrade: second launch after the deploy is on the new build')
      await wait(3000)
      ok((await bar(q).count()) === 0 && q.loads === 1, 'upgrade: no bar and no reload once current')
      return context.close()
    }
    ok(!(await isNew(p)), 'launch: opens at once on the installed build')
    ok(await barShows(p), 'launch: Refresh bar appears by itself')
    ok(p.loads === 1, 'launch: no automatic reload')
    await p.getByRole('button', { name: 'Refresh', exact: true }).click()
    await p.waitForFunction((n) => document.querySelector('script[type=module]')?.src.endsWith(n), NEW)
    await wait(3000)
    ok((await isNew(p)) && (await bar(p).count()) === 0 && p.loads === 2, 'launch: Refresh lands on the new build once, bar gone')
    await context.setOffline(true)
    await p.reload()
    ok(await p.locator('.appbar').isVisible(), 'offline: the new build opens with no signal')
    await context.close()
  },
  async resume() {
    if (upgrade) return
    const { context, page } = await installed()
    for (const k of ['1', '2']) await page.locator('.key', { hasText: new RegExp(`^${k}$`) }).click()
    fresh = true
    await page.evaluate(() => {
      window.__skew = 61000
      document.dispatchEvent(new Event('visibilitychange'))
    })
    ok(await barShows(page), 'resume: an open app gets the Refresh bar')
    ok(page.loads === 1 + 1 && (await page.locator('.app').innerText()).includes('12'), 'resume: no reload, typed price kept')
    const box = await page.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth, tab: Math.round(document.querySelector('nav').getBoundingClientRect().bottom), h: innerHeight, key: Math.round(Math.max(...[...document.querySelectorAll('.key')].map((k) => k.getBoundingClientRect().bottom))), nav: Math.round(document.querySelector('nav').getBoundingClientRect().top) }))
    ok(!box.over && box.tab === box.h && box.key <= box.nav, `resume: Pay still fits at 375x667 with the bar ${JSON.stringify(box)}`)
    fs.mkdirSync('.scratch', { recursive: true })
    await page.screenshot({ path: '.scratch/update-bar.png' })
    await page.getByRole('button', { name: 'Dismiss update' }).click()
    ok((await bar(page).count()) === 0, 'resume: dismiss hides the bar')
    await context.close()
  },
}
for (const run of Object.values(scenarios)) await run() // one after the other: they share the "deployed" flag
ok(errors.length === 0, `no page or CSP errors ${[...new Set(errors)].slice(0, 3).join(' | ')}`)
await browser.close()
server.close()
console.log(`UPDATE-CHECK: ${failed} fail`)
process.exit(failed ? 1 : 0)
