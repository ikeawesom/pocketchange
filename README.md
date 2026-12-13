# PocketChange

Offline travel cash helper. Enter the price at the till and it shows which notes and coins to
hand over, and what change to expect - for the currency you are travelling with, one-handed,
with no signal.

Free, no account, no API key. Everything stays on your device.

> Work in progress. The full README (install, currencies, sources) lands with v1.

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # production build with service worker, into dist/
npm run preview  # serve dist/ to check offline behaviour
```

Stack: Vite, Preact, TypeScript, Vitest, vite-plugin-pwa.
