import type { Currency } from '../schema.ts'

// Verified 2026-12-14. Cash rounding to 5c is national, not euro-wide, so
// cashRounding is null and 1c/2c stay listed (legal tender everywhere).
export const EUR: Currency = {
  code: 'EUR',
  name: 'Euro',
  symbol: '€',
  minorUnits: 2, // 100 cent = 1 euro
  cashRounding: null,
  roundingNote:
    'No euro-wide rounding, but some countries round the cash total to the nearest 5c - for example Ireland (voluntary), Estonia (since 1 January 2025), the Netherlands, Finland and Belgium. Card payments are never rounded. 1c and 2c coins stay legal tender everywhere.',
  noteFormatHint:
    'Two note designs circulate (original and the newer Europa series); each value keeps one colour. Coins have a common side and a national side that varies by country.',
  denominations: [
    { value: 20000, type: 'note', label: '€200', color: '#B8862E', ink: 'dark', hint: 'Yellow-brown.' },
    { value: 10000, type: 'note', label: '€100', color: '#2E7D32', ink: 'light', hint: 'Green.' },
    { value: 5000, type: 'note', label: '€50', color: '#EF6C00', ink: 'dark', hint: 'Orange.' },
    { value: 2000, type: 'note', label: '€20', color: '#1565C0', ink: 'light', hint: 'Blue.' },
    { value: 1000, type: 'note', label: '€10', color: '#C62828', ink: 'light', hint: 'Red.' },
    { value: 500, type: 'note', label: '€5', color: '#8A8D91', ink: 'dark', hint: 'Grey.' },
    { value: 200, type: 'coin', label: '€2', color: '#C0C2C4', ink: 'dark', hint: 'Silver ring with a gold centre. Lettering on the edge.' },
    { value: 100, type: 'coin', label: '€1', color: '#C9A227', ink: 'dark', hint: 'Gold ring with a silver centre.' },
    { value: 50, type: 'coin', label: '50c', color: '#C9A227', ink: 'dark', hint: 'Gold coloured.' },
    { value: 20, type: 'coin', label: '20c', color: '#C9A227', ink: 'dark', hint: 'Gold coloured. Smooth edge with seven indents.' },
    { value: 10, type: 'coin', label: '10c', color: '#C9A227', ink: 'dark', hint: 'Gold coloured.' },
    { value: 5, type: 'coin', label: '5c', color: '#B7642F', ink: 'light', hint: 'Copper coloured.' },
    { value: 2, type: 'coin', label: '2c', color: '#B7642F', ink: 'light', hint: 'Copper coloured. Often not given as change where shops round.' },
    { value: 1, type: 'coin', label: '1c', color: '#B7642F', ink: 'light', hint: 'Copper coloured. Often not given as change where shops round.' },
  ],
  excluded: [
    {
      label: '€500',
      reason:
        'Still legal tender, but the ECB stopped producing it in 2016 and stopped issuing it (around end-2018); it is not in the Europa series and is very unlikely at a till.',
    },
  ],
  sources: [
    {
      covers: 'banknote denominations €5-€500',
      publisher: 'European Central Bank',
      url: 'https://www.ecb.europa.eu/euro/banknotes/denominations/html/index.en.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknote colours per denomination; €500 no longer issued but legal tender; coin edges',
      publisher: 'European Central Bank',
      url: 'https://ecb.europa.eu/euro/visually/html/index.en.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: '€500 production and issuance stopped, remains legal tender',
      publisher: 'European Central Bank',
      url: 'https://www.ecb.europa.eu/press/pr/date/2016/html/pr160504.en.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'Europa series has six denominations; first series still legal tender until an announced date',
      publisher: 'European Central Bank',
      url: 'https://www.ecb.europa.eu/euro/banknotes/europa/html/index.en.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coin denominations 1c-€2',
      publisher: 'European Central Bank',
      url: 'https://www.ecb.europa.eu/euro/coins/html/index.en.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coin colours and metals (copper, Nordic gold, two-tone €1/€2)',
      publisher: 'European Central Bank',
      url: 'https://www.ecb.europa.eu/euro/coins/common/html/index.en.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'common side and national side on coins',
      publisher: 'European Commission (DG ECFIN)',
      url: 'https://economy-finance.ec.europa.eu/euro/euro-coins-and-notes/euro-coins_en',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'Irish voluntary 5c rounding of cash totals; 1c/2c legal tender; Netherlands, Finland and Belgium also round',
      publisher: 'Central Bank of Ireland',
      url: 'https://www.centralbank.ie/consumer-hub/rounding',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'Estonian 5c cash rounding rule from 1 January 2025; 1c/2c still legal tender',
      publisher: 'Eesti Pank',
      url: 'https://www.eestipank.ee/en/press/merchants-will-need-make-preparations-rounding-rule-will-apply-next-year-05082024',
      checkedOn: '2026-12-14',
      primary: true,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Hex colours approximate the ECB colour names (grey, red, blue, orange, green, yellow-brown) and coin colours (copper, gold, two-tone). The rounding-country list is not exhaustive: it names only countries confirmed by a central bank page read this session (Eesti Pank says six other euro countries already round, naming only Finland). €200 is kept because it is currently issued; whether a given shop accepts it is not sourced.',
}
