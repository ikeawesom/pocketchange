// Web app manifest, kept apart from vite.config.ts so a test can check it.
// Colours and icons are placeholders until the /swe-design identity slice.
export const THEME_COLOR = '#0e5c58'
export const BACKGROUND_COLOR = '#0e5c58'

export const manifest = {
  name: 'PocketChange',
  short_name: 'PocketChange',
  description:
    'Offline travel cash helper - shows which notes and coins to hand over, and what change to expect.',
  id: '/',
  start_url: '/',
  scope: '/',
  display: 'standalone' as const,
  orientation: 'portrait' as const,
  theme_color: THEME_COLOR,
  background_color: BACKGROUND_COLOR,
  icons: [
    { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}
