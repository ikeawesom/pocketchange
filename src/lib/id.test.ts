import { describe, expect, it } from 'vitest'
import { newId } from './id.ts'

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('newId', () => {
  it('uses randomUUID when present', () => {
    expect(newId()).toMatch(V4)
  })

  it('falls back to getRandomValues when randomUUID is missing (insecure context)', () => {
    const noUuid = { getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) } as unknown as Crypto
    const a = newId(noUuid)
    const b = newId(noUuid)
    expect(a).toMatch(V4)
    expect(a).not.toBe(b)
  })
})
