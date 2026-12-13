// Frozen currency data schema (contract for slice 3). One file per currency in
// ./currencies/<CODE>.ts exporting `const <CODE>: Currency`.
//
// Standing rule 1: never invent a denomination. Every value and its circulation
// status is checked against a real source (central bank / mint first) and the
// source is recorded in `sources` before it ships.

import type { CashRounding, EngineCurrency } from '../engine/types.ts'

export interface Source {
  /** What this source verifies, e.g. 'banknotes', 'coins', 'cash rounding'. */
  covers: string
  publisher: string
  url: string
  /** YYYY-MM-DD the page was read. */
  checkedOn: string
  /** true for the issuing central bank / mint / treasury / statute. */
  primary: boolean
}

/** A legal-tender piece deliberately left out of `denominations`. */
export interface Excluded {
  label: string
  reason: string
}

export interface Currency extends EngineCurrency {
  /** English name, e.g. 'Thai baht'. */
  name: string
  // `denominations` (inherited): circulating pieces a traveller will plausibly
  // hand over or get as change, sorted DESCENDING, integer minor units.
  // Rarely-seen legal tender (USD $2, JPY ¥2000, ...) goes in `excluded`, not
  // there, so the engine never suggests it.

  /** Required here (null = none), optional only for engine test fixtures. */
  cashRounding: CashRounding | null
  /** Free-text caveat when rounding varies (e.g. EUR differs by country). */
  roundingNote?: string
  /** Shown once in the note guide, e.g. polymer-vs-paper guidance. */
  noteFormatHint?: string
  excluded: Excluded[]
  /** At least one; at least one with primary: true. */
  sources: Source[]
  /** YYYY-MM-DD the dataset was last verified. */
  verifiedOn: string
  /** Honest caveats about provenance (e.g. colours are approximations). */
  provenanceNote?: string
}
