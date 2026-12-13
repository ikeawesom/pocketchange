import type { Currency } from '../schema.ts'

export const PHP: Currency = {
  code: 'PHP',
  name: 'Philippine peso',
  symbol: '₱',
  minorUnits: 2, // 100 sentimo = 1 peso; 25 sentimo coin circulates
  cashRounding: null,
  noteFormatHint:
    '₱50, ₱100, ₱500 and ₱1000 come in paper (national heroes) and plastic (wildlife) versions with the same colours. Same value either way.',
  denominations: [
    { value: 100000, type: 'note', label: '₱1000', color: '#4FC3F7', ink: 'dark', hint: 'Light blue.' },
    { value: 50000, type: 'note', label: '₱500', color: '#F9C80E', ink: 'dark', hint: 'Yellow.' },
    { value: 10000, type: 'note', label: '₱100', color: '#8E5A9B', ink: 'light', hint: 'Violet-mauve.' },
    { value: 5000, type: 'note', label: '₱50', color: '#C62828', ink: 'light' },
    {
      value: 2000, type: 'coin', label: '₱20', color: '#CD7F32', ink: 'dark',
      hint: 'Large coin, bronze ring with a silver centre. An orange ₱20 note of the same value also still circulates.',
    },
    { value: 1000, type: 'coin', label: '₱10', color: '#B9BDC1', ink: 'dark' },
    {
      value: 500, type: 'coin', label: '₱5', color: '#B9BDC1', ink: 'dark',
      hint: 'Newer ₱5 coins are nine-sided; older round ones look like ₱1.',
    },
    { value: 100, type: 'coin', label: '₱1', color: '#B9BDC1', ink: 'dark' },
    { value: 25, type: 'coin', label: '25¢', color: '#B9BDC1', ink: 'dark', hint: '25 sentimo. Small change only.' },
  ],
  excluded: [
    {
      label: '₱200',
      reason: 'BSP ended production in 2021 due to low usage; still legal tender but rarely seen.',
    },
    {
      label: '1 sentimo',
      reason: 'Legal tender, but worth a hundredth of a peso and not practical for travellers to hand over or expect.',
    },
    {
      label: '5 sentimo',
      reason: 'Legal tender, but worth a twentieth of a peso and not practical for travellers to hand over or expect.',
    },
    {
      label: '10 sentimo',
      reason: 'Older BSP-series coin only; no 10 sentimo in the current NGC coin series.',
    },
  ],
  sources: [
    {
      covers: 'banknotes (NGC series values ₱20-₱1000)',
      publisher: 'Bangko Sentral ng Pilipinas',
      url: 'https://www.bsp.gov.ph/SitePages/CoinsAndNotes/NewGenerationCurrencyBanknotes.aspx',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknotes (polymer series shares colour and size with paper); coin series overview',
      publisher: 'Bangko Sentral ng Pilipinas',
      url: 'https://www.bsp.gov.ph/SitePages/CoinsAndNotes/CoinsAndNotes.aspx',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (NGC series 1, 5, 25 sentimo and ₱1, ₱5, ₱10, ₱20; nine-sided ₱5; bi-colour ₱20)',
      publisher: 'Bangko Sentral ng Pilipinas',
      url: 'https://www.bsp.gov.ph/Pages/CoinsAndNotes/Coins/NewGenerationCurrencyCoinSeries.aspx',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'circulation status (older BSP coin series incl. 10 sentimo still legal tender)',
      publisher: 'Bangko Sentral ng Pilipinas',
      url: 'https://www.bsp.gov.ph/SitePages/CoinsAndNotes/BSPCoinSeries.aspx',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'note colours, coin metals, ₱200 production end, ₱20 note and coin coexisting',
      publisher: 'Wikipedia (New Generation Currency Series)',
      url: 'https://en.wikipedia.org/wiki/New_Generation_Currency_Series',
      checkedOn: '2026-12-14',
      primary: false,
    },
    {
      covers: 'polymer ₱50/₱100/₱500 release; paper and polymer co-circulate',
      publisher: 'The Philippine Star',
      url: 'https://www.philstar.com/headlines/2024/12/23/2409261/p50-p100-p500-polymer-banknotes-released-today',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values from BSP. BSP pages read this session list no colours or metals, so note colours and coin metals (nickel-plated steel; ₱20 bronze-plated ring) come from Wikipedia; hexes approximate those names. ₱20 is one chip typed as a coin: note and coin are both legal tender and the note is leaving circulation by attrition. The 1 and 5 sentimo exclusion is a judgement on practicality, not a sourced usage figure. A 2026 ASEAN ₱10 commemorative coin also circulates at face value.',
}
