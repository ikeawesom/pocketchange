import type { Currency } from '../schema.ts'

// Ported unchanged from cash-aid (verified there 2026-09-21). Values and order
// are the THB parity baseline for the engine tests - do not edit them.
export const THB: Currency = {
  code: 'THB',
  name: 'Thai baht',
  symbol: '฿',
  minorUnits: 2, // 100 satang = 1 baht
  cashRounding: null,
  // Paper and polymer 20/50/100 share one colour and design per BOT, so one chip each.
  noteFormatHint: 'Some notes are plastic with a small clear window. Same value either way.',
  denominations: [
    { value: 100000, type: 'note', label: '฿1000', color: '#6D4C41', ink: 'light' },
    { value: 50000, type: 'note', label: '฿500', color: '#7B1FA2', ink: 'light' },
    { value: 10000, type: 'note', label: '฿100', color: '#C62828', ink: 'light' },
    { value: 5000, type: 'note', label: '฿50', color: '#1565C0', ink: 'light' },
    { value: 2000, type: 'note', label: '฿20', color: '#4CAF50', ink: 'dark' },
    { value: 1000, type: 'coin', label: '฿10', color: '#B9BDC1', ink: 'dark', hint: 'Silver ring with a gold centre.' },
    { value: 500, type: 'coin', label: '฿5', color: '#B9BDC1', ink: 'dark' },
    {
      value: 200, type: 'coin', label: '฿2', color: '#C9A227', ink: 'dark',
      hint: 'Gold coloured. Older ฿2 coins are silver and easy to mistake for ฿1.',
    },
    { value: 100, type: 'coin', label: '฿1', color: '#B9BDC1', ink: 'dark' },
    { value: 50, type: 'coin', label: '50¢', color: '#B7642F', ink: 'light', hint: 'Rare. Mostly supermarket change.' },
    { value: 25, type: 'coin', label: '25¢', color: '#B7642F', ink: 'light', hint: 'Rare. Mostly supermarket change.' },
  ],
  excluded: [],
  sources: [
    {
      covers: 'banknotes (values, colours, paper and polymer both legal tender)',
      publisher: 'Bank of Thailand',
      url: 'https://www.bot.or.th/en/our-roles/banknotes/History-and-Series-of-Banknote-And-Commemorative/current-series-of-banknotes.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins in daily use (25 and 50 satang, 1, 2, 5, 10 baht)',
      publisher: 'Treasury Department, Chiang Mai Treasury Museum',
      url: 'https://emuseum-chiangmai.treasury.go.th/news/290469',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (values, metals)',
      publisher: 'Numista',
      url: 'https://en.numista.com/catalogue/thailand.html',
      checkedOn: '2026-09-21',
      primary: false,
    },
  ],
  verifiedOn: '2026-09-21',
  provenanceNote:
    'Coin values confirmed by a Treasury Department page on 2026-12-14 (primary); metals and colours rest on Numista (corroboration grade, 403 to automated fetches since). Hex colours approximate sourced colour names; BOT publishes no swatch.',
}
