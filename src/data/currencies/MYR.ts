import type { Currency } from '../schema.ts'

export const MYR: Currency = {
  code: 'MYR',
  name: 'Malaysian ringgit',
  symbol: 'RM',
  minorUnits: 2, // 100 sen = 1 ringgit; 5-50 sen coins circulate
  // BNM: total bill (not each item) rounded to the nearest 5 sen - 1, 2, 6, 7 down; 3, 4, 8, 9 up.
  cashRounding: { step: 5, rule: 'nearest' },
  roundingNote:
    'Applies to the total of an over-the-counter bill, not to each item. Card and e-wallet payments are usually charged exactly.',
  noteFormatHint: 'RM1 and RM5 are plastic (polymer). Older-series notes of the same value are still legal tender.',
  denominations: [
    { value: 10000, type: 'note', label: 'RM100', color: '#6A1B9A', ink: 'light' },
    { value: 5000, type: 'note', label: 'RM50', color: '#00897B', ink: 'light', hint: 'Green-blue.' },
    { value: 2000, type: 'note', label: 'RM20', color: '#EF6C00', ink: 'dark' },
    { value: 1000, type: 'note', label: 'RM10', color: '#C62828', ink: 'light' },
    { value: 500, type: 'note', label: 'RM5', color: '#2E7D32', ink: 'light', hint: 'Plastic note with a clear window.' },
    { value: 100, type: 'note', label: 'RM1', color: '#1565C0', ink: 'light', hint: 'Plastic note. There is no RM1 coin.' },
    { value: 50, type: 'coin', label: '50 sen', color: '#C9A227', ink: 'dark', hint: 'Gold coloured.' },
    {
      value: 20, type: 'coin', label: '20 sen', color: '#C9A227', ink: 'dark',
      hint: 'Gold coloured. Older 20 sen coins are silver.',
    },
    { value: 10, type: 'coin', label: '10 sen', color: '#B9BDC1', ink: 'dark' },
    { value: 5, type: 'coin', label: '5 sen', color: '#B9BDC1', ink: 'dark', hint: 'Smallest coin - totals round to 5 sen.' },
  ],
  excluded: [
    {
      label: '1 sen',
      reason:
        'Still legal tender per BNM, but no 1 sen exists in the current coin series and cash totals have been rounded to 5 sen since 1 April 2008, so it is no longer needed or handed out.',
    },
    {
      label: 'RM2',
      reason: 'Discontinued note (issue suspended 2000); described as still legal tender but not seen in circulation.',
    },
  ],
  sources: [
    {
      covers: 'banknotes (current series RM100, RM50, RM20, RM10, RM5, RM1)',
      publisher: 'Bank Negara Malaysia',
      url: 'https://www.bnm.gov.my/our-roles/currency/current-banknote-series-2012-present/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknotes (RM1 and RM5 polymer; existing series remain legal tender)',
      publisher: 'Bank Negara Malaysia',
      url: 'https://www.bnm.gov.my/-/new-banknotes-series-issued-into-circulation-from-16-july-2012',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (current series 50, 20, 10, 5 sen; yellow and silver coloured)',
      publisher: 'Bank Negara Malaysia',
      url: 'https://www.bnm.gov.my/our-roles/currency/current-coin-series-2012-present/',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'cash rounding (nearest 5 sen on the bill total; 1 sen stays legal tender)',
      publisher: 'Bank Negara Malaysia',
      url: 'https://www.bnm.gov.my/-/introduction-of-a-rounding-mechanism-for-over-the-counter-payments',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'circulation status (RM1 coin ceased to be legal tender 7 December 2005)',
      publisher: 'Bank Negara Malaysia',
      url: 'https://www.bnm.gov.my/-/rm1-coin-to-be-withdrawn-from-circulation',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'note colours, coin metals and colours, 1 sen and RM2 status',
      publisher: 'Wikipedia (Malaysian ringgit)',
      url: 'https://en.wikipedia.org/wiki/Malaysian_ringgit',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values, circulation status and rounding are from BNM. BNM pages read this session give no per-denomination colours, so note colours (RM50 given as cyan/green-blue) and which coins are yellow vs silver come from Wikipedia. Hex colours approximate those colour names. The RM1 coin is not listed because it is no longer legal tender.',
}
