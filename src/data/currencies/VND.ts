import type { Currency } from '../schema.ts'

export const VND: Currency = {
  code: 'VND',
  name: 'Vietnamese dong',
  symbol: '₫',
  minorUnits: 0, // no sub-unit; smallest legal-tender piece is the ₫100 note
  cashRounding: null,
  noteFormatHint: '₫10000 and up are plastic (polymer); ₫5000 and below are paper.',
  denominations: [
    { value: 500000, type: 'note', label: '₫500000', color: '#2A8FB8', ink: 'light' },
    { value: 200000, type: 'note', label: '₫200000', color: '#A0402E', ink: 'light' },
    { value: 100000, type: 'note', label: '₫100000', color: '#2E6B3F', ink: 'light' },
    { value: 50000, type: 'note', label: '₫50000', color: '#B0476E', ink: 'light' },
    {
      value: 20000, type: 'note', label: '₫20000', color: '#1F3F8A', ink: 'light',
      hint: 'Dark blue - easy to mix up with the blue ₫500000. Count the zeros.',
    },
    { value: 10000, type: 'note', label: '₫10000', color: '#B8A23A', ink: 'dark' },
    { value: 5000, type: 'note', label: '₫5000', color: '#2C4A7A', ink: 'light' },
    { value: 2000, type: 'note', label: '₫2000', color: '#6B4A2E', ink: 'light' },
    { value: 1000, type: 'note', label: '₫1000', color: '#7A4E9A', ink: 'light' },
  ],
  excluded: [
    { label: '₫500', reason: 'Legal tender paper note but rarely used.' },
    { label: '₫200', reason: 'Legal tender paper note but rarely used.' },
    { label: '₫100', reason: 'Legal tender paper note but rarely ever used for transactions.' },
    {
      label: '₫5000 coin',
      reason: 'Legal tender but the State Bank stopped distributing coins in 2011 and coins are not used.',
    },
    {
      label: '₫2000 coin',
      reason: 'Legal tender but the State Bank stopped distributing coins in 2011 and coins are not used.',
    },
    {
      label: '₫1000 coin',
      reason: 'Legal tender but the State Bank stopped distributing coins in 2011 and coins are not used.',
    },
    {
      label: '₫500 coin',
      reason: 'Legal tender but the State Bank stopped distributing coins in 2011 and coins are not used.',
    },
    {
      label: '₫200 coin',
      reason: 'Legal tender but the State Bank stopped distributing coins in 2011 and coins are not used.',
    },
  ],
  sources: [
    {
      covers: 'banknotes and coins (values, polymer/cotton, colours, coin metals)',
      publisher: 'State Bank of Vietnam',
      url: 'https://sbv.gov.vn/en/money-issuance',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'all 12 note and 5 coin denominations remain legal tender (January 2026)',
      publisher: 'Tuoi Tre News',
      url: 'https://news.tuoitre.vn/vietnam-cbank-denies-plan-to-scrap-low-denomination-banknotes-103260124144731209.htm',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'usage: ₫100-₫500 notes rarely used; coins withdrawn from distribution 2011 and not used',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Vietnamese_%C4%91%E1%BB%93ng',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values, materials and colour names from the State Bank of Vietnam. Which pieces are rarely used (small notes, all coins) is from Wikipedia only - no SBV usage statement found. Hex colours approximate the SBV colour names.',
}
