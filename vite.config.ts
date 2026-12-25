/// <reference types="vitest/config" />
import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'
import { manifest } from './pwa.manifest.ts'

// `vite preview` serves the same security headers as production (vercel.json), so the CSP is
// exercised locally before deploy.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[]
}
const securityHeaders = Object.fromEntries(
  vercel.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]),
)

export default defineConfig({
  // Shown in Settings > Data and privacy, so a bug report can name its build.
  define: { __BUILD__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'dev') },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      // registered by src/ui/update/updater.ts, which also offers the Refresh bar
      injectRegister: false,
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest,
      workbox: {
        // Everything the app needs is precached, so it launches with no signal.
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest,woff2}'],
        globIgnores: ['og.png'], // link previews only
        // a new version takes over as soon as it is downloaded; the open page offers a refresh
        skipWaiting: true,
        clientsClaim: true,
        // Cache-first app shell: a weak signal never stalls launch (DECISIONS.md 2).
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/_vercel\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  preview: { headers: securityHeaders },
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['**/node_modules/**', 'dist/**', 'marketing/**'],
  },
})
