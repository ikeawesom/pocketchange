import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { manifest } from './pwa.manifest.ts'

describe('web app manifest', () => {
  test('every icon it names exists in public/', () => {
    for (const icon of manifest.icons) {
      expect(existsSync(new URL(`./public/${icon.src}`, import.meta.url)), icon.src).toBe(true)
    }
  })

  test('has an installable icon set: 192, 512 and a maskable', () => {
    const sizes = manifest.icons.map((i) => `${i.sizes}/${i.purpose}`)
    expect(sizes).toContain('192x192/any')
    expect(sizes).toContain('512x512/any')
    expect(sizes).toContain('512x512/maskable')
  })

  test('carries no personal branding from the reference app', () => {
    expect(JSON.stringify(manifest)).not.toMatch(/rene/i)
  })
})

test('vercel.json serves launch links as the app', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
  expect(rewrites).toEqual([{ source: '/r/:code', destination: '/index.html' }])
})
