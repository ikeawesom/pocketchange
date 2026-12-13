import type { Currency } from '../schema.ts'

// Verified 2026-12-14. Bank of England notes only; Scottish and Northern Irish
// issues share the values and are covered by noteFormatHint, not extra chips.
export const GBP: Currency = {
  code: 'GBP',
  name: 'Pound sterling',
  symbol: '£',
  minorUnits: 2, // 100 pence = 1 pound
  cashRounding: null,
  noteFormatHint:
    'All notes are plastic and bigger values are bigger notes. Notes show Queen Elizabeth II or King Charles III - both are valid. Banks in Scotland and Northern Ireland issue their own pound notes; they are not legal tender in England, so a shop there may refuse them.',
  denominations: [
    { value: 5000, type: 'note', label: '£50', color: '#C62828', ink: 'light', hint: 'Red. Shows Alan Turing.' },
    { value: 2000, type: 'note', label: '£20', color: '#6A1B9A', ink: 'light', hint: 'Purple. Shows JMW Turner.' },
    { value: 1000, type: 'note', label: '£10', color: '#E07B1F', ink: 'dark', hint: 'Orange. Shows Jane Austen.' },
    { value: 500, type: 'note', label: '£5', color: '#1E9AA8', ink: 'dark', hint: 'Turquoise-blue. Shows Winston Churchill.' },
    { value: 200, type: 'coin', label: '£2', color: '#BFA24A', ink: 'dark', hint: 'Two-tone: gold outer ring, silver centre.' },
    { value: 100, type: 'coin', label: '£1', color: '#C9A227', ink: 'dark', hint: '12-sided, two-tone: gold outer ring, silver centre.' },
    { value: 50, type: 'coin', label: '50p', color: '#B9BDC1', ink: 'dark', hint: 'Silver, seven-sided.' },
    { value: 20, type: 'coin', label: '20p', color: '#B9BDC1', ink: 'dark', hint: 'Silver.' },
    { value: 10, type: 'coin', label: '10p', color: '#B9BDC1', ink: 'dark', hint: 'Silver.' },
    { value: 5, type: 'coin', label: '5p', color: '#B9BDC1', ink: 'dark', hint: 'Silver.' },
    { value: 2, type: 'coin', label: '2p', color: '#B7642F', ink: 'light', hint: 'Copper coloured.' },
    { value: 1, type: 'coin', label: '1p', color: '#B7642F', ink: 'light', hint: 'Copper coloured.' },
  ],
  excluded: [],
  sources: [
    {
      covers: 'banknotes (£5, £10, £20, £50 on polymer; portraits; King Charles III and Queen Elizabeth II notes co-circulate)',
      publisher: 'Bank of England',
      url: 'https://www.bankofengland.co.uk/banknotes/current-banknotes',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'paper £20 and £50 ceased to be legal tender 30 September 2022',
      publisher: 'Bank of England',
      url: 'https://www.bankofengland.co.uk/banknotes/withdrawn-banknotes',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'legal tender in England and Wales vs Scotland and Northern Ireland; legal tender does not oblige a shop to accept',
      publisher: 'Bank of England',
      url: 'https://www.bankofengland.co.uk/faq/banknote',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banks that issue Scottish and Northern Irish notes',
      publisher: 'Bank of England',
      url: 'https://www.bankofengland.co.uk/banknotes/scottish-and-northern-ireland-banknotes',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'circulating coin denominations 1p-£2; 12-sided £1; heptagonal 50p; bicolour £2',
      publisher: 'The Royal Mint',
      url: 'https://www.royalmint.com/discover/uk-coins/coin-design-and-specifications/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'note main colours and sizes (size grows with value)',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Bank_of_England_note_issues',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'coin compositions (copper-plated steel, nickel-plated steel, cupronickel, bimetallic £1/£2)',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Coins_of_the_pound_sterling',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Denominations and legal-tender status are from the Bank of England and the Royal Mint. Note colours (turquoise-blue, orange, purple, red) and coin metals are corroboration grade (Wikipedia): the Bank pages read this session name only foil colours. Hex colours approximate those colour names. Withdrawn paper notes are omitted because they are no longer legal tender. "May refuse" for Scottish and Northern Irish notes in England is derived from the Bank FAQ (not legal tender there; legal tender does not oblige acceptance).',
}
