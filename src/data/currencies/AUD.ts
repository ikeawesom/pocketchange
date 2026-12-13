import type { Currency } from '../schema.ts'

// Verified 2026-12-14. Cash totals round to the nearest 5c (no 1c/2c in
// circulation since 1992); the smallest listed piece is 5c, so step 5 is payable.
export const AUD: Currency = {
  code: 'AUD',
  name: 'Australian dollar',
  symbol: 'A$',
  minorUnits: 2, // 100 cents = 1 dollar
  cashRounding: { step: 5, rule: 'nearest' },
  roundingNote:
    'Cash totals are rounded to the nearest 5c (1-2c down, 3-4c up), on the whole bill, not each item. Card payments are charged the exact amount.',
  noteFormatHint:
    'All notes are plastic and bigger values are longer notes. Older designs are still valid.',
  denominations: [
    { value: 10000, type: 'note', label: 'A$100', color: '#2E7D32', ink: 'light', hint: 'Green.' },
    { value: 5000, type: 'note', label: 'A$50', color: '#F2C200', ink: 'dark', hint: 'Yellow.' },
    { value: 2000, type: 'note', label: 'A$20', color: '#C62828', ink: 'light', hint: 'Red.' },
    { value: 1000, type: 'note', label: 'A$10', color: '#1565C0', ink: 'light', hint: 'Blue.' },
    { value: 500, type: 'note', label: 'A$5', color: '#8E5BA8', ink: 'light', hint: 'Purple.' },
    { value: 200, type: 'coin', label: 'A$2', color: '#C9A227', ink: 'dark', hint: 'Gold coloured and smaller than the A$1.' },
    { value: 100, type: 'coin', label: 'A$1', color: '#C9A227', ink: 'dark', hint: 'Gold coloured and larger than the A$2.' },
    { value: 50, type: 'coin', label: '50c', color: '#B9BDC1', ink: 'dark', hint: 'Silver, 12-sided.' },
    { value: 20, type: 'coin', label: '20c', color: '#B9BDC1', ink: 'dark', hint: 'Silver.' },
    { value: 10, type: 'coin', label: '10c', color: '#B9BDC1', ink: 'dark', hint: 'Silver.' },
    { value: 5, type: 'coin', label: '5c', color: '#B9BDC1', ink: 'dark', hint: 'Silver.' },
  ],
  excluded: [
    {
      label: '1c',
      reason: 'Reissue ceased 1 February 1992; no longer in circulation. Still legal tender only up to 20c in 1c/2c coins.',
    },
    {
      label: '2c',
      reason: 'Reissue ceased 1 February 1992; no longer in circulation. Still legal tender only up to 20c in 1c/2c coins.',
    },
  ],
  sources: [
    {
      covers: 'banknotes in circulation ($5, $10, $20, $50, $100; polymer)',
      publisher: 'Reserve Bank of Australia',
      url: 'https://banknotes.rba.gov.au/australias-banknotes/banknotes-in-circulation/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'legal tender of banknotes; 1c/2c no longer circulating, legal tender up to 20c',
      publisher: 'Reserve Bank of Australia',
      url: 'https://banknotes.rba.gov.au/legal/legal-tender/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'reissue of 1c and 2c coins ceased 1 February 1992',
      publisher: 'Reserve Bank of Australia (Annual Report 1992)',
      url: 'https://www.rba.gov.au/publications/annual-reports/rba/1992/ope-cus-service.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '1c/2c withdrawn, cash payments rounded to the nearest five cents',
      publisher: 'Royal Australian Mint',
      url: 'https://ramint.gov.au/australian-coin-history',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '5c coin (cupronickel, 19.41 mm) and list of circulating coins',
      publisher: 'Royal Australian Mint',
      url: 'https://ramint.gov.au/five-cents',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '50c coin (cupronickel, 12-sided, 31.65 mm)',
      publisher: 'Royal Australian Mint',
      url: 'https://ramint.gov.au/collect/national-coin-collection/circulating-coins/fifty-cents',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '$1 coin (copper-aluminium-nickel, 25.00 mm)',
      publisher: 'Royal Australian Mint',
      url: 'https://ramint.gov.au/collect/national-coin-collection/circulating-coins/one-dollar',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '$2 coin (copper-aluminium-nickel, 20.50 mm)',
      publisher: 'Royal Australian Mint',
      url: 'https://ramint.gov.au/collect/national-coin-collection/circulating-coins/two-dollars',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'cash rounding rule detail (11-12c down, 13-14c up, total bill, cash only)',
      publisher: 'Consumer Protection, Government of Western Australia',
      url: 'https://consumerprotection.wa.gov.au/rounding',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'note colours, sizes, both polymer series lawfully current',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Banknotes_of_the_Australian_dollar',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Denominations and the 5c rounding are from the RBA and the Royal Australian Mint; the digit-by-digit rule is from a state consumer regulator (the ACCC page refused automated access). Note colours and sizes are corroboration grade (Wikipedia); RBA pages read this session give no colours. Hex colours approximate the colour names; coin colours are derived from Mint-stated metals (cupronickel = silver, copper-aluminium-nickel = gold). Rounding is a practice tied to the 1992 coin withdrawal, not shown here as a statute.',
}
