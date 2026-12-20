import { describe, expect, it } from 'vitest'
import { filterToPick, pickToFilter } from './TripSwitch.tsx'

describe('trip pick mapping', () => {
  it('maps picks to filters and back', () => {
    expect(pickToFilter('all')).toEqual({ kind: 'all' })
    expect(pickToFilter(null)).toEqual({ kind: 'none' })
    expect(pickToFilter('t1')).toEqual({ kind: 'trip', id: 't1' })
    for (const v of ['all', null, 't1']) expect(filterToPick(pickToFilter(v))).toBe(v)
  })
})
