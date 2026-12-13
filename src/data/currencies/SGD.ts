import type { Currency } from '../schema.ts'

export const SGD: Currency = {
  code: 'SGD',
  name: 'Singapore dollar',
  symbol: 'S$',
  minorUnits: 2, // 100 cents = 1 dollar; 5-50 cent coins circulate
  cashRounding: null,
  noteFormatHint: 'S$2, S$5 and S$10 come in both paper and plastic (polymer) versions. Same value either way.',
  denominations: [
    { value: 10000, type: 'note', label: 'S$100', color: '#E67E22', ink: 'dark' },
    { value: 5000, type: 'note', label: 'S$50', color: '#1565C0', ink: 'light' },
    { value: 1000, type: 'note', label: 'S$10', color: '#C62828', ink: 'light' },
    { value: 500, type: 'note', label: 'S$5', color: '#2E7D32', ink: 'light' },
    { value: 200, type: 'note', label: 'S$2', color: '#6A1B9A', ink: 'light' },
    {
      value: 100, type: 'coin', label: 'S$1', color: '#C9A227', ink: 'dark',
      hint: 'Gold ring with a silver centre. Older S$1 coins are all gold coloured.',
    },
    { value: 50, type: 'coin', label: '50¢', color: '#B9BDC1', ink: 'dark' },
    { value: 20, type: 'coin', label: '20¢', color: '#B9BDC1', ink: 'dark' },
    { value: 10, type: 'coin', label: '10¢', color: '#B9BDC1', ink: 'dark' },
    { value: 5, type: 'coin', label: '5¢', color: '#C9A227', ink: 'dark', hint: 'Small gold-coloured coin.' },
  ],
  excluded: [
    {
      label: 'S$10000',
      reason: 'MAS stopped issuing it from 1 October 2014; still legal tender but not used in shops.',
    },
    {
      label: 'S$1000',
      reason: 'MAS stopped issuing it from 1 January 2021; still legal tender but not used in shops.',
    },
    {
      label: '1¢',
      reason: 'MAS stopped issuing it on 1 April 2002 as the public was not using it; still legal tender.',
    },
  ],
  sources: [
    {
      covers: 'banknotes (Portrait series values, colours, paper and polymer issues; S$1000 and S$10000 status)',
      publisher: 'Monetary Authority of Singapore',
      url: 'https://www.mas.gov.sg/currency/circulation-currency/circulation-currency-notes',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (third series values and metals; 1 cent status; second series still legal tender)',
      publisher: 'Monetary Authority of Singapore',
      url: 'https://www.mas.gov.sg/currency/circulation-currency/circulation-currency-coins',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'circulation status (all MAS notes and coins since 1967 are legal tender)',
      publisher: 'Monetary Authority of Singapore',
      url: 'https://www.mas.gov.sg/currency/circulation-currency',
      checkedOn: '2026-12-14',
      primary: true,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'All from MAS. Note hexes approximate MAS colour names. MAS gives coin metals, not colours: brass-plated (5 cents, S$1 outer ring) is shown gold and nickel-plated (10-50 cents, S$1 centre) silver. No statutory cash rounding rule was found; the smallest circulating coin is 5 cents.',
}
