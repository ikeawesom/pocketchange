import { describe, expect, it } from 'vitest'
import { MAIN_TOUR, MINI_TOURS } from './tour-steps.ts'
import { nextMiniTour } from './next-tour.ts'

describe('MAIN_TOUR', () => {
  it('has 6-9 steps with unique ids and non-empty copy', () => {
    expect(MAIN_TOUR.length).toBeGreaterThanOrEqual(6)
    expect(MAIN_TOUR.length).toBeLessThanOrEqual(9)
    expect(new Set(MAIN_TOUR.map((s) => s.id)).size).toBe(MAIN_TOUR.length)
    expect(MAIN_TOUR.every((s) => s.title && s.body)).toBe(true)
  })

  it('opens and closes with centred cards', () => {
    expect(MAIN_TOUR[0].target).toBeUndefined()
    expect(MAIN_TOUR.at(-1)?.target).toBeUndefined()
    expect(MAIN_TOUR.slice(1, -1).every((s) => s.target)).toBe(true)
  })

  it('targets only anchors that exist on the Pay screen', () => {
    const ok = ['pay-currency', 'pay-guide', 'pay-price', 'pay-options', 'pay-trays', 'pay-done', 'tabbar']
    expect(MAIN_TOUR.slice(1, -1).every((s) => ok.includes(s.target!))).toBe(true)
  })
})

describe('MINI_TOURS', () => {
  it('has 1-3 targeted steps each; ids unique across all tours', () => {
    const all = [...MAIN_TOUR, ...Object.values(MINI_TOURS).flat()]
    expect(Object.keys(MINI_TOURS)).toEqual(['trips', 'wallet', 'history'])
    for (const steps of Object.values(MINI_TOURS)) {
      expect(steps.length).toBeGreaterThanOrEqual(1)
      expect(steps.length).toBeLessThanOrEqual(3)
      expect(steps.every((s) => s.target && s.title && s.body)).toBe(true)
    }
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it('does not use the removed pay-trip anchor', () => {
    expect(MAIN_TOUR.some((s) => s.target === 'pay-trip')).toBe(false)
  })

  it('uses no em dashes', () => {
    const text = [...MAIN_TOUR, ...Object.values(MINI_TOURS).flat()].map((s) => s.title + s.body).join('')
    expect(text.includes('\u2014')).toBe(false)
  })
})

describe('nextMiniTour', () => {
  type Id = 'a' | 'b' | 'c'
  const cands = (e: Partial<Record<Id, boolean>>) =>
    (['a', 'b', 'c'] as const).map((id) => ({ id, eligible: e[id] ?? false }))

  it('returns null when nothing is eligible', () => {
    expect(nextMiniTour<Id>({ candidates: cands({}), seen: [] })).toBeNull()
  })

  it('picks the first eligible unseen candidate', () => {
    expect(nextMiniTour<Id>({ candidates: cands({ b: true, c: true }), seen: [] })).toBe('b')
    expect(nextMiniTour<Id>({ candidates: cands({ b: true, c: true }), seen: ['b'] })).toBe('c')
  })

  it('lets justDid win over order when eligible and unseen', () => {
    expect(nextMiniTour<Id>({ candidates: cands({ a: true, c: true }), seen: [], justDid: 'c' })).toBe('c')
  })

  it('ignores justDid when ineligible or seen', () => {
    expect(nextMiniTour<Id>({ candidates: cands({ a: true }), seen: [], justDid: 'c' })).toBe('a')
    expect(nextMiniTour<Id>({ candidates: cands({ a: true, c: true }), seen: ['c'], justDid: 'c' })).toBe('a')
  })

  it('shows each tour once', () => {
    expect(nextMiniTour<Id>({ candidates: cands({ a: true, b: true }), seen: ['a', 'b'] })).toBeNull()
  })
})
