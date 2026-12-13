import type { Currency } from '../schema.ts'

// Verified 2026-12-14. Every note is the same size and green-backed, so the
// chip shades are deliberately close; the hint and noteFormatHint carry that.
export const USD: Currency = {
  code: 'USD',
  name: 'US dollar',
  symbol: '$',
  minorUnits: 2, // 100 cents = 1 dollar
  cashRounding: null,
  roundingNote:
    'The US stopped making pennies in 2025 but they remain legal tender. Treasury guidance (non-binding) suggests shops round cash totals to the nearest 5¢; each business decides, so you may get pennies or a rounded total.',
  noteFormatHint:
    'Every note is the same size and mostly green - check the big number in the corner. Older designs stay legal tender.',
  denominations: [
    { value: 10000, type: 'note', label: '$100', color: '#3F5E4C', ink: 'light', hint: 'Newer notes have a "100" that shifts from copper to green.' },
    { value: 5000, type: 'note', label: '$50', color: '#4A5F73', ink: 'light', hint: 'Newer notes have a blue and red tint.' },
    { value: 2000, type: 'note', label: '$20', color: '#5B7350', ink: 'light', hint: 'Newer notes have a green and peach tint.' },
    { value: 1000, type: 'note', label: '$10', color: '#7A6538', ink: 'light', hint: 'Newer notes have an orange, yellow and red tint.' },
    { value: 500, type: 'note', label: '$5', color: '#5F5470', ink: 'light', hint: 'Newer notes have a light purple and grey tint.' },
    { value: 100, type: 'note', label: '$1', color: '#2F5D3A', ink: 'light', hint: 'Same size as every other note.' },
    { value: 25, type: 'coin', label: '25¢', color: '#B9BDC1', ink: 'dark', hint: 'Quarter.' },
    { value: 10, type: 'coin', label: '10¢', color: '#B9BDC1', ink: 'dark', hint: 'Dime.' },
    { value: 5, type: 'coin', label: '5¢', color: '#B9BDC1', ink: 'dark', hint: 'Nickel.' },
    {
      value: 1, type: 'coin', label: '1¢', color: '#B7642F', ink: 'light',
      hint: 'Penny. Copper coloured. No longer made - some shops round cash totals to 5¢ instead.',
    },
  ],
  excluded: [
    {
      label: '$2',
      reason:
        'Still issued and legal tender, but not typically used for everyday transactions and rarely seen (US Currency Education Program).',
    },
    {
      label: '$1 coin',
      reason: 'Legal tender, but since 2012 the US Mint makes most dollar coins for collectors; rare in change.',
    },
    {
      label: '50¢',
      reason: 'Legal tender, but since 2002 the US Mint makes most half dollars for collectors; rare in change.',
    },
    {
      label: '$500 and higher',
      reason: 'No longer printed or in circulation (BEP).',
    },
  ],
  sources: [
    {
      covers: 'banknotes (currently issued $1-$100, background colour tints, all designs legal tender)',
      publisher: 'US Currency Education Program (Federal Reserve Board)',
      url: 'https://www.uscurrency.gov/denominations',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '$100 colour-shifting features, older currency remains valid',
      publisher: 'US Currency Education Program (Federal Reserve Board)',
      url: 'https://www.uscurrency.gov/denominations/100',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '$2 note still issued, legal tender, not typically used for everyday transactions',
      publisher: 'US Currency Education Program (Federal Reserve Board)',
      url: 'https://www.uscurrency.gov/ar/node/61',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'green backs; $500 and higher no longer in print or circulation',
      publisher: 'Bureau of Engraving and Printing',
      url: 'https://www.bep.gov/currency/faqs',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'all notes the same size',
      publisher: 'US Government Accountability Office (WatchBlog)',
      url: 'https://www.gao.gov/blog/using-money-when-you-cant-see-it',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'penny production stopped, still legal tender, voluntary nearest-5¢ cash rounding guidance',
      publisher: 'US Department of the Treasury',
      url: 'https://home.treasury.gov/news/featured-stories/penny-production-cessation-faqs',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'penny copper and zinc; ceased circulating 2025',
      publisher: 'United States Mint (kids site)',
      url: 'https://kids.usmint.gov/about-the-mint/penny',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'nickel 25% nickel / 75% copper, circulating',
      publisher: 'United States Mint (kids site)',
      url: 'https://kids.usmint.gov/about-the-mint/nickel',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'quarter copper-nickel clad, circulating',
      publisher: 'United States Mint (kids site)',
      url: 'https://kids.usmint.gov/about-the-mint/quarter',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'dime is a circulating coin',
      publisher: 'United States Mint (kids site)',
      url: 'https://kids.usmint.gov/about-the-mint/dime',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'half dollar mostly made for collecting since 2002',
      publisher: 'United States Mint (kids site)',
      url: 'https://kids.usmint.gov/about-the-mint/half-dollar',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'dollar coin mostly made for collecting since 2012; golden colour',
      publisher: 'United States Mint (kids site)',
      url: 'https://kids.usmint.gov/about-the-mint/dollar',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'nickel, dime, quarter and half dollar circulating in 2026 (250th anniversary designs); penny out of circulation',
      publisher: 'The Philadelphia Inquirer',
      url: 'https://www.inquirer.com/business/us-mint-nickels-dimes-quarters-semiquincentennial-update-20260702.html',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Hex colours approximate sourced colour names: notes are green-backed with the front tints uscurrency.gov names ($100 has no sourced tint, so a plain green shade); coin colours are derived from Mint-stated metals (copper-nickel = silver, copper and zinc = copper). The main usmint.gov coin pages refused automated access (403), so coin facts come from the US Mint kids site. The 1¢ coin is kept as a chip because it is still legal tender and rounding is voluntary; drop it if shops have stopped giving pennies. The Mint and the Inquirer disagree slightly on the half dollar (a 2026 circulating design exists), so 50¢ stays excluded as rare in change.',
}
