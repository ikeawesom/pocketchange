// Shared contract for the tours. No app-specific imports.

export interface TourStep {
  id: string
  /** Matches `data-tour="<target>"` in the page. Omit for a centred card. */
  target?: string
  title: string
  body: string
}

export interface TourState {
  /** True until the user finishes or skips the main tour. */
  mainPending: boolean
  /** Ids of mini tours already shown. */
  seen: string[]
}
