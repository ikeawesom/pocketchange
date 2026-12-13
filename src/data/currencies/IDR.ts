import type { Currency } from '../schema.ts'

export const IDR: Currency = {
  code: 'IDR',
  name: 'Indonesian rupiah',
  symbol: 'Rp',
  minorUnits: 0, // no sub-unit circulates
  cashRounding: null,
  noteFormatHint: '2022 and older (2016) notes of the same value both circulate with similar colours. Same value either way.',
  denominations: [
    { value: 100000, type: 'note', label: 'Rp100000', color: '#C62828', ink: 'light' },
    { value: 50000, type: 'note', label: 'Rp50000', color: '#1565C0', ink: 'light' },
    { value: 20000, type: 'note', label: 'Rp20000', color: '#2E7D32', ink: 'light' },
    { value: 10000, type: 'note', label: 'Rp10000', color: '#6A3D9A', ink: 'light' },
    { value: 5000, type: 'note', label: 'Rp5000', color: '#8D6E63', ink: 'light' },
    { value: 2000, type: 'note', label: 'Rp2000', color: '#9E9E9E', ink: 'dark' },
    {
      value: 1000, type: 'note', label: 'Rp1000', color: '#8BC34A', ink: 'dark',
      hint: 'Green like Rp20000 - count the zeros. A silver Rp1000 coin is worth the same.',
    },
    { value: 500, type: 'coin', label: 'Rp500', color: '#D5D8DB', ink: 'dark', hint: 'Largest coin (27 mm), light aluminium.' },
    { value: 200, type: 'coin', label: 'Rp200', color: '#D5D8DB', ink: 'dark', hint: 'Light aluminium, 25 mm.' },
    { value: 100, type: 'coin', label: 'Rp100', color: '#D5D8DB', ink: 'dark', hint: 'Smallest light aluminium coin, 23 mm.' },
  ],
  excluded: [
    {
      label: 'Rp1000 coin',
      reason: 'Common, but worth the same as the Rp1000 note; one chip per value, so treat the coin as the note.',
    },
    { label: 'Rp50', reason: 'Legal tender coin but rarely used.' },
    { label: 'Rp1', reason: '1970 coin, still listed by Bank Indonesia but worth far below any price; never given as change.' },
  ],
  sources: [
    {
      covers: 'banknotes and coins issued (2022 and 2016 notes; 2016 coins; Rp50 1999 and Rp1 1970 coins)',
      publisher: 'Bank Indonesia',
      url: 'https://www.bi.go.id/id/rupiah/gambar-uang/default.aspx',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'banknote dominant colours (2022 series detail pages, Kertas ID 1-7)',
      publisher: 'Bank Indonesia',
      url: 'https://www.bi.go.id/id/rupiah/gambar-uang/Detail-Uang.aspx?Bahan=Kertas&ID=1',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'coin metals and diameters (2016 series detail pages, Logam ID 1-4)',
      publisher: 'Bank Indonesia',
      url: 'https://www.bi.go.id/id/rupiah/gambar-uang/Detail-Uang.aspx?Bahan=Logam&ID=1',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'all previously issued notes and coins remain legal tender; 2022 follows 2016 design',
      publisher: 'Bank Indonesia',
      url: 'https://www.bi.go.id/id/publikasi/ruang-media/news-release/Pages/sp_2421922.aspx',
      checkedOn: '2026-12-14',
      primary: true,
    },
    {
      covers: 'usage: Rp50 rarely used; Rp100-Rp1000 coins current',
      publisher: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Indonesian_rupiah',
      checkedOn: '2026-12-14',
      primary: false,
    },
  ],
  verifiedOn: '2026-12-14',
  provenanceNote:
    'Values, note colour names and coin metals from Bank Indonesia. Rp50 rarity from Wikipedia only; Rp1 exclusion is a judgment from its face value. Coin colours derived from BI metal specs. Hex colours approximate those names.',
}
