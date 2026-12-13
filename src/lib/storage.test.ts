import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isString, readJSON, remove, writeJSON } from './storage.ts'

class MemStorage {
  m = new Map<string, string>()
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null }
  setItem(k: string, v: string) { this.m.set(k, v) }
  removeItem(k: string) { this.m.delete(k) }
}

describe('storage', () => {
  let mem: MemStorage
  beforeEach(() => {
    mem = new MemStorage()
    ;(globalThis as { localStorage?: unknown }).localStorage = mem
  })
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage
  })

  it('round-trips with the prefix', () => {
    writeJSON('home', 'SGD')
    expect(mem.getItem('pocketchange.home')).toBe('"SGD"')
    expect(readJSON('home', isString, 'X')).toBe('SGD')
  })
  it('falls back on invalid JSON or a failed guard', () => {
    mem.setItem('pocketchange.home', '{bad')
    expect(readJSON('home', isString, 'X')).toBe('X')
    mem.setItem('pocketchange.home', '42')
    expect(readJSON('home', isString, 'X')).toBe('X')
  })
  it('falls back with no storage at all', () => {
    delete (globalThis as { localStorage?: unknown }).localStorage
    expect(readJSON('home', isString, 'X')).toBe('X')
    writeJSON('home', 'SGD')
    remove('home')
  })
})
