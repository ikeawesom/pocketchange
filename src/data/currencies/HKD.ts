import type { Currency } from '../schema.ts'

export const HKD: Currency = {
  code: 'HKD',
  name: 'Hong Kong dollar',
  symbol: 'HK$',
  minorUnits: 2, // 100 cents = 1 dollar; 10-50 cent coins circulate
  cashRounding: null,
  noteFormatHint:
    'HK$20-HK$500 notes are issued by three banks (HSBC, Bank of China, Standard Chartered) with different designs but the same colour per value. Older designs are still legal tender.',
  denominations: [
    { value: 50000, type: 'note', label: 'HK$500', color: '#6D4C41', ink: 'light', hint: 'Brown.' },
    { value: 10000, type: 'note', label: 'HK$100', color: '#C62828', ink: 'light' },
    { value: 5000, type: 'note', label: 'HK$50', color: '#2E7D32', ink: 'light' },
    { value: 2000, type: 'note', label: 'HK$20', color: '#1565C0', ink: 'light' },
    {
      value: 1000, type: 'note', label: 'HK$10', color: '#6A1B9A', ink: 'light',
      hint: 'Purple government note, paper or plastic. A HK$10 coin (silver ring, gold centre) is the same value.',
    },
    { value: 500, type: 'coin', label: 'HK$5', color: '#B9BDC1', ink: 'dark', hint: 'Thick silver coin with lettering on the edge.' },
    { value: 200, type: 'coin', label: 'HK$2', color: '#B9BDC1', ink: 'dark', hint: 'Silver with a scalloped (wavy) edge.' },
    { value: 100, type: 'coin', label: 'HK$1', color: '#B9BDC1', ink: 'dark' },
    { value: 50, type: 'coin', label: '50¢', color: '#C9A227', ink: 'dark' },
    { value: 20, type: 'coin', label: '20¢', color: '#C9A227', ink: 'dark', hint: 'Scalloped (wavy) edge.' },
    { value: 10, type: 'coin', label: '10¢', color: '#C9A227', ink: 'dark' },
  ],
  excluded: [
    {
      label: 'HK$1000',
      reason: 'Legal tender, but most Hong Kong shops refuse it over counterfeit fears, so it is not suggested for payment.',
    },
    {
      label: 'HK$10 bank-issued note',
      reason: 'Older green HK$10 notes from the note-issuing banks remain legal tender but are no longer printed; one HK$10 chip covers the value.',
    },
  ],
  sources: [
    {
      covers: 'banknotes (values in everyday circulation, issuers, HK$10 paper and polymer)',
      publisher: 'Hong Kong Monetary Authority',
      url: 'https://www.hkma.gov.hk/eng/key-functions/money/hong-kong-currency/notes',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknotes (2018 series keeps the same colour scheme; existing notes remain legal tender)',
      publisher: 'Hong Kong Monetary Authority',
      url: 'https://www.hkma.gov.hk/eng/news-and-media/press-releases/2018/07/20180724-5',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'note colours (gold HK$1000, brown HK$500, red HK$100, green HK$50, blue HK$20)',
      publisher: 'Hong Kong Monetary Authority (Quarterly Bulletin, September 2004)',
      url: 'https://www.hkma.gov.hk/media/eng/publication-and-research/quarterly-bulletin/qb200409/fa3.pdf',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'HK$10 polymer note circulates alongside paper notes and coins; all legal tender',
      publisher: 'Hong Kong Monetary Authority',
      url: 'https://www.hkma.gov.hk/eng/key-functions/money/hong-kong-currency/notes/design-security-features-of-ten-dollar-polymer-notes/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (HK$10, HK$5, HK$2, HK$1, 50, 20, 10 cents; older coins remain legal tender)',
      publisher: 'Hong Kong Monetary Authority',
      url: 'https://www.hkma.gov.hk/eng/key-functions/money/hong-kong-currency/coins/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coin edges and HK$10 bimetal (white ring, brass core)',
      publisher: 'Hong Kong Monetary Authority (Security Features for Hong Kong Coins leaflet)',
      url: 'https://www.hkma.gov.hk/media/eng/doc/key-functions/monetary-stability/notes-and-coins/Leaflet_e.pdf',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coin metals (brass-plated / nickel-brass cents, copper-nickel dollars)',
      publisher: 'World Coins Info',
      url: 'https://worldcoinsinfo.com/world/hongkong-coins.html',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'HK$10 government note colour (purple)',
      publisher: 'Wikipedia (Hong Kong ten-dollar note)',
      url: 'https://en.wikipedia.org/wiki/Hong_Kong_ten-dollar_note',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'HK$1000 widely refused by businesses',
      publisher: 'Wikipedia (Banknotes of the Hong Kong dollar)',
      url: 'https://en.wikipedia.org/wiki/Banknotes_of_the_Hong_Kong_dollar',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values and note colours from HKMA. The HK$10 note colour and the HK$1000 refusal come from Wikipedia; coin metals from a coin catalogue (cents shown gold, dollars silver). Hexes approximate sourced colour names. HK$10 is one chip typed as the government note; the HK$10 coin is equally common.',
}
