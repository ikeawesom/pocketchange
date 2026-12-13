import type { Currency } from '../schema.ts'

export const JPY: Currency = {
  code: 'JPY',
  name: 'Japanese yen',
  symbol: '¥',
  minorUnits: 0, // smallest piece issued is the ¥1 coin; no sub-unit circulates
  cashRounding: null,
  noteFormatHint:
    'New 2024 notes (Shibusawa ¥10000, Tsuda ¥5000, Kitasato ¥1000) and older designs in the same colours both circulate. Same value either way.',
  denominations: [
    { value: 10000, type: 'note', label: '¥10000', color: '#7A5A3A', ink: 'light' },
    { value: 5000, type: 'note', label: '¥5000', color: '#7E57C2', ink: 'light' },
    { value: 1000, type: 'note', label: '¥1000', color: '#1E63B5', ink: 'light' },
    {
      value: 500, type: 'coin', label: '¥500', color: '#C8A951', ink: 'dark',
      hint: 'Largest coin, gold coloured. The 2021 coin is two-tone; older ones are plain gold.',
    },
    { value: 100, type: 'coin', label: '¥100', color: '#B9BDC1', ink: 'dark', hint: 'Silver, no hole.' },
    { value: 50, type: 'coin', label: '¥50', color: '#C7CACD', ink: 'dark', hint: 'Silver with a hole.' },
    { value: 10, type: 'coin', label: '¥10', color: '#A8643A', ink: 'light', hint: 'Copper coloured.' },
    { value: 5, type: 'coin', label: '¥5', color: '#D4B04A', ink: 'dark', hint: 'Gold coloured with a hole.' },
    { value: 1, type: 'coin', label: '¥1', color: '#DCDFE2', ink: 'dark', hint: 'Very light aluminium.' },
  ],
  excluded: [
    {
      label: '¥2000',
      reason:
        'Legal tender but rarely seen - about 0.6% of notes in circulation and none printed since 2004. Mostly an Okinawa curiosity.',
    },
  ],
  sources: [
    {
      covers: 'banknotes currently issued (¥10000, ¥5000, ¥2000, ¥1000)',
      publisher: 'Bank of Japan',
      url: 'https://www.boj.or.jp/en/note_tfjgs/note/valid/index.htm',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '2024 banknote series (¥10000, ¥5000, ¥1000, first issued 3 July 2024)',
      publisher: 'Bank of Japan',
      url: 'https://www.boj.or.jp/en/note_tfjgs/note/n_note/index.htm',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '2024 banknote portraits',
      publisher: 'National Printing Bureau of Japan',
      url: 'https://www.npb.go.jp/en/n_banknote/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'older banknote designs remain legal tender',
      publisher: 'Bank of Japan',
      url: 'https://www.boj.or.jp/en/about/education/oshiete/money/c07.htm',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (values, metals, sizes; older 500 yen designs still valid)',
      publisher: 'Ministry of Finance Japan',
      url: 'https://www.mof.go.jp/english/policy/currency/coin/circulating_coins/list.htm',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '¥2000 note circulation status (about 0.6% of notes, none printed since 2004)',
      publisher: 'Nippon.com',
      url: 'https://www.nippon.com/en/japan-data/h02483/',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'banknote main colours (brown, purple, blue)',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Banknotes_of_the_Japanese_yen',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values and legal-tender status from the Bank of Japan and Ministry of Finance. Note colour names from Wikipedia (BOJ publishes no colour names); coin colours derived from the MOF metal list. Hex colours approximate those names.',
}
