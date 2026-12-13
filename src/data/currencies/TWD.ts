import type { Currency } from '../schema.ts'

export const TWD: Currency = {
  code: 'TWD',
  name: 'New Taiwan dollar',
  symbol: 'NT$',
  minorUnits: 0, // the NT$0.5 coin exists but is excluded, so whole dollars only
  cashRounding: null,
  denominations: [
    { value: 1000, type: 'note', label: 'NT$1000', color: '#2F6DB5', ink: 'light' },
    { value: 500, type: 'note', label: 'NT$500', color: '#8B5A2B', ink: 'light' },
    { value: 100, type: 'note', label: 'NT$100', color: '#C0392B', ink: 'light' },
    { value: 50, type: 'coin', label: 'NT$50', color: '#C9A227', ink: 'dark', hint: 'Largest gold coin (28 mm).' },
    { value: 10, type: 'coin', label: 'NT$10', color: '#B9BDC1', ink: 'dark', hint: 'Larger silver coin (26 mm).' },
    { value: 5, type: 'coin', label: 'NT$5', color: '#C7CACD', ink: 'dark', hint: 'Smaller silver coin (22 mm).' },
    { value: 1, type: 'coin', label: 'NT$1', color: '#D4B04A', ink: 'dark', hint: 'Small gold coin (20 mm).' },
  ],
  excluded: [
    {
      label: 'NT$2000',
      reason: 'Legal tender but rarely used - about 3.9% of note value in 2020, roughly 2 for every 100 NT$1000 notes.',
    },
    {
      label: 'NT$200',
      reason: 'Legal tender but rarely used - about 0.4% of note value in 2020.',
    },
    {
      label: 'NT$20',
      reason: 'Legal tender coin but rarely used in practice.',
    },
    {
      label: 'NT$0.5',
      reason: 'Legal tender coin but rarely used; prices are in whole dollars.',
    },
  ],
  sources: [
    {
      covers: 'banknotes and coins in circulation (NT$2000-NT$100 notes, NT$50-NT$0.5 coins)',
      publisher: 'Central Bank of the Republic of China (Taiwan)',
      url: 'https://www.cbc.gov.tw/en/cp-503-944-F6444-2.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknote composition by value at end 2020 (NT$2000 3.92%, NT$200 0.40%)',
      publisher: 'Central Bank of the Republic of China (Taiwan) - Annual Report 2020',
      url: 'https://www.cbc.gov.tw/dl-171075-d7c3bd91bc8b470196da655e734946b7.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'NT$50 coin (aluminium-bronze, 28 mm)',
      publisher: 'Central Bank of the Republic of China (Taiwan)',
      url: 'https://www.cbc.gov.tw/en/cp-775-26914-1A4D8-2.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'NT$10 coin (cupro-nickel, 26 mm)',
      publisher: 'Central Bank of the Republic of China (Taiwan)',
      url: 'https://www.cbc.gov.tw/en/cp-775-26910-961DB-2.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'NT$5 coin (cupro-nickel, 22 mm)',
      publisher: 'Central Bank of the Republic of China (Taiwan)',
      url: 'https://www.cbc.gov.tw/en/cp-775-26909-F48DD-2.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'NT$1 coin (aluminium-bronze, 20 mm)',
      publisher: 'Central Bank of the Republic of China (Taiwan)',
      url: 'https://www.cbc.gov.tw/en/cp-775-26908-6E769-2.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknote main colours; NT$20 and NT$0.5 coins rarely used',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/New_Taiwan_dollar',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values, coin metals and NT$200/NT$2000 usage from the Central Bank (CBC). NT$20 and NT$0.5 rarity and note colour names from Wikipedia only. Coin colours derived from CBC metal specs. Hex colours approximate those names.',
}
