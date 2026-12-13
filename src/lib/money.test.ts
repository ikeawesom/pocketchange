import { describe, expect, it } from 'vitest'
import { groupDigits, money } from './money.ts'

describe('money', () => {
  it('groups the integer part only', () => {
    expect(groupDigits('฿1234.50')).toBe('฿1,234.50')
    expect(groupDigits('-S$1000000')).toBe('-S$1,000,000')
    expect(groupDigits('¥999')).toBe('¥999')
  })
  it('formats real currencies', () => {
    expect(money(123450, 'THB')).toBe('฿1,234.50')
    expect(money(150000, 'IDR')).toBe('Rp150,000')
    expect(money(5, 'SGD')).toBe('S$0.05')
  })
})
