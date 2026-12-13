import type { Currency } from '../schema.ts'

export const CNY: Currency = {
  code: 'CNY',
  name: 'Chinese yuan (renminbi)',
  symbol: '¥',
  minorUnits: 2, // 1 yuan = 10 jiao = 100 fen; 1 and 5 jiao coins circulate
  cashRounding: null,
  noteFormatHint:
    'Several editions of the same note (1999, 2005, 2015, 2019, 2020) circulate together at equal value with the same main colour.',
  denominations: [
    { value: 10000, type: 'note', label: '¥100', color: '#C62828', ink: 'light' },
    { value: 5000, type: 'note', label: '¥50', color: '#2E7D32', ink: 'light' },
    { value: 2000, type: 'note', label: '¥20', color: '#795548', ink: 'light', hint: 'Brown.' },
    { value: 1000, type: 'note', label: '¥10', color: '#1A3A6B', ink: 'light', hint: 'Blue-black.' },
    { value: 500, type: 'note', label: '¥5', color: '#6A1B9A', ink: 'light' },
    {
      value: 100, type: 'coin', label: '¥1', color: '#B9BDC1', ink: 'dark',
      hint: 'Silver coin. An olive-green ¥1 note of the same value also circulates.',
    },
    {
      value: 50, type: 'coin', label: '¥0.5', color: '#B9BDC1', ink: 'dark',
      hint: '5 jiao (5角). 2019 coins are silver; older ones are gold coloured.',
    },
    { value: 10, type: 'coin', label: '¥0.1', color: '#B9BDC1', ink: 'dark', hint: '1 jiao (1角). Smallest silver coin.' },
  ],
  excluded: [
    {
      label: '1 fen',
      reason: 'Fen coins are still legal tender per PBOC, but are not part of the current (fifth) series and are rarely seen.',
    },
    {
      label: '2 fen',
      reason: 'Fen coins are still legal tender per PBOC, but are not part of the current (fifth) series and are rarely seen.',
    },
    {
      label: '5 fen',
      reason: 'Fen coins are still legal tender per PBOC, but are not part of the current (fifth) series and are rarely seen.',
    },
  ],
  sources: [
    {
      covers: 'banknotes and coins (fifth series values, main colours, coin metals, editions)',
      publisher: "People's Bank of China (Overview of PRC currency, January 2024)",
      url: 'https://www.pbc.gov.cn/huobijinyinju/147948/147954/147956/5204143/index.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknotes (2020 ¥5 circulates alongside existing notes at equal value)',
      publisher: "People's Bank of China (Announcement No. 9 [2020])",
      url: 'https://nanjing.pbc.gov.cn/en/3688241/3688663/3721229/2025080817515097294/index.html',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'circulation status (fifth series main, fourth still circulating, fen coins not withdrawn)',
      publisher: "People's Bank of China, Guiyang branch",
      url: 'https://guiyang.pbc.gov.cn/eportal/fileDir/image_public/UserFiles/guiyang/upload/File/人民币发行的版本.pdf',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coins (2019 5 jiao changed from golden yellow to nickel white; 2019 issues circulate at par)',
      publisher: 'ifeng News (reproducing PBOC Announcement No. 4 [2019])',
      url: 'https://news.ifeng.com/c/7mGLTzaTAp6',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values, note colours (red, green, brown, blue-black, purple, olive green) and coin metals from the PBOC currency overview (Word file linked from the cited page). Hexes approximate those names. ¥1 is one chip typed as a coin; the ¥1 note is equally legal tender. Fourth-series notes and jiao notes still in use are not listed. No statutory cash rounding rule was found.',
}
