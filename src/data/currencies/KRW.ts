import type { Currency } from '../schema.ts'

export const KRW: Currency = {
  code: 'KRW',
  name: 'South Korean won',
  symbol: '₩',
  minorUnits: 0, // smallest legal-tender piece is the ₩1 coin
  cashRounding: null,
  denominations: [
    {
      value: 50000, type: 'note', label: '₩50000', color: '#E0B12E', ink: 'dark',
      hint: 'Yellow-gold. The ₩5000 is orange - count the zeros.',
    },
    { value: 10000, type: 'note', label: '₩10000', color: '#3E8E4E', ink: 'light' },
    { value: 5000, type: 'note', label: '₩5000', color: '#E07B39', ink: 'dark' },
    { value: 1000, type: 'note', label: '₩1000', color: '#3F7CC4', ink: 'light' },
    { value: 500, type: 'coin', label: '₩500', color: '#B9BDC1', ink: 'dark', hint: 'Largest silver coin.' },
    { value: 100, type: 'coin', label: '₩100', color: '#C7CACD', ink: 'dark', hint: 'Silver, a little smaller than ₩500.' },
    { value: 50, type: 'coin', label: '₩50', color: '#D2CFC4', ink: 'dark' },
    {
      value: 10, type: 'coin', label: '₩10', color: '#B26B3F', ink: 'light',
      hint: 'Small copper coin. Older ₩10 coins are larger and brass coloured.',
    },
  ],
  excluded: [
    {
      label: '₩5',
      reason: 'Legal tender but not made for circulation since 2006 (mint sets only); shops do not give it as change.',
    },
    {
      label: '₩1',
      reason: 'Legal tender but not made for circulation since 2006 (mint sets only); shops do not give it as change.',
    },
  ],
  sources: [
    {
      covers: 'banknotes and coins currently in circulation (₩50000-₩1000 notes, ₩500-₩1 coins)',
      publisher: 'Bank of Korea',
      url: 'https://www.bok.or.kr/eng/main/contents.do?menuNo=400179',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknote series and issue dates',
      publisher: 'Bank of Korea',
      url: 'https://www.bok.or.kr/eng/main/contents.do?menuNo=400114',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (values, metals, sizes)',
      publisher: 'Bank of Korea',
      url: 'https://www.bok.or.kr/eng/main/contents.do?menuNo=400113',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '₩1 and ₩5 coins not produced since 2006; coin use declining',
      publisher: 'Korea JoongAng Daily',
      url: 'https://www.koreajoongangdaily.com/business/keep-the-change-bok-mulls-cutting-coin-production-as-rejection-at-stores-hits-circulation/12861843',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'banknote main colours; ₩1 and ₩5 rarely in circulation; 2006 smaller ₩10 coin',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/South_Korean_won',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values and status from the Bank of Korea. ₩1/₩5 circulation status from Korea JoongAng Daily and Wikipedia. Note colour names from Wikipedia; coin colours derived from BOK metal specs. Hex colours approximate those names.',
}
