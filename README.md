# PocketChange

Offline travel cash helper. Enter the price at the till and it shows which notes and coins to
hand over, and what change to expect - for the currency you are travelling with, one-handed,
with no signal.

Free, no account, no API key. Your wallet, trips and payments stay on your device.

## What it does

- **Pay** - type a price, tap Done, and see what to hand over and what comes back. Switch between
  Exact, Fewest pieces, Clean change, or pick your own notes. A notes and coins guide shows what
  each denomination looks like.
- **Wallet** - optionally track the cash you carry. Suggestions then only use notes you hold, and
  confirming a payment updates the wallet. History lists every payment, filterable by trip, with
  undo.
- **Trips** - group spending by trip, with totals in your home currency at the rate stored on
  each payment. Your cash is shared across trips.
- **Settings** - home currency, live or manual exchange rates, light/dark theme, backup export and
  import, and clear all data.

## Currencies

THB, JPY, KRW, TWD, VND, IDR, MYR, SGD, PHP, HKD, CNY, USD, EUR, GBP, AUD. Every denomination and
its circulation status is checked against an official source (central bank first); the sources are
recorded in each file under `src/data/currencies/`. Rarely-seen legal tender is listed as excluded.

## Privacy and network

Your wallet, trips and payments live in your browser's localStorage on this device. Online, the app
makes two kinds of request: exchange rates from
[open.er-api.com](https://www.exchangerate-api.com) (rates by ExchangeRate-API), and one anonymous,
cookieless page view per launch through Vercel Web Analytics on the app's own domain. A page view
carries only `/` or a launch link code such as `/r/cs-awesom`, never a trip or amount. The app works fully offline with a cached or manual rate. A strict Content
Security Policy (`vercel.json`) allows no other origin.

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # production build with service worker, into dist/
npm run preview  # serve dist/ with the production security headers, to check offline behaviour
```

Stack: Vite, Preact, TypeScript, Vitest, vite-plugin-pwa. Fonts are self-hosted (@fontsource).
Adding a currency = one file in `src/data/currencies/` plus one line in `src/data/index.ts`; the
schema and fixture tests cover it automatically.
