import { describe, expect, test } from 'vitest'
import { onceAs, visitPath } from './analytics'

describe('visit counting', () => {
  test('keeps a launch link code, without a trailing slash', () => {
    expect(visitPath('/r/cs-awesom')).toBe('/r/cs-awesom')
    expect(visitPath('/r/st-baht/')).toBe('/r/st-baht')
  })

  test('anything else counts as the home page', () => {
    for (const p of ['/', '/index.html', '/r/', '/r/Bad_Code', '/r/a/b', '/trips/abc']) expect(visitPath(p)).toBe('/')
  })

  test('sends one view per launch, never the hash or query', () => {
    const send = onceAs('/r/dm-baht')
    expect(send({ type: 'pageview', url: 'https://pocket.ikelim.dev/?q=1#/trips/secret-id' })).toEqual({
      type: 'pageview',
      url: 'https://pocket.ikelim.dev/r/dm-baht',
    })
    expect(send({ url: 'https://pocket.ikelim.dev/#/wallet/history' })).toBeNull()
  })
})
