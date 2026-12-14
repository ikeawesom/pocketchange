// Steps as data. A step with a `target` spotlights `data-tour="<target>"`; one without is a
// centred card. Steps whose target is not visible are dropped when the tour starts.

import type { TourStep } from './tour-types.ts'

export const MAIN_TOUR: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to PocketChange',
    body: 'A quick look at the Pay screen. Skip any time - you can replay it from Settings, Appearance.',
  },
  {
    id: 'currency',
    target: 'pay-currency',
    title: 'Pick the currency',
    body: 'Tap here to switch to the money you are spending. Trip currencies are listed first.',
  },
  {
    id: 'guide',
    target: 'pay-guide',
    title: 'Notes and coins',
    body: 'Not sure what a note looks like? The guide shows every note and coin in circulation.',
  },
  {
    id: 'price',
    target: 'pay-price',
    title: 'Type the price',
    body: 'Enter what the till says. The keypad is below.',
  },
  {
    id: 'options',
    target: 'pay-options',
    title: 'Choose a plan',
    body: 'Fewest pieces, exact, or clean change. Tap My own to pick the notes yourself.',
  },
  {
    id: 'trays',
    target: 'pay-trays',
    title: 'Hand over, get back',
    body: 'The top tray is what to hand over. The bottom one is the change to expect.',
  },
  {
    id: 'done-key',
    target: 'pay-done',
    title: 'Done',
    body: 'Tap Done to collapse the keypad. Then Paid records the payment and updates your wallet.',
  },
  {
    id: 'tabs',
    target: 'tabbar',
    title: 'Around the app',
    body: 'Trips groups your spending, Wallet tracks your cash and history, Settings has the rest.',
  },
  {
    id: 'finish',
    title: "You're set",
    body: 'Safe travels. Each tab shows a short tip the first time you open it.',
  },
]

/** Keys are the ids stored in `TourState.seen`. Step ids are unique across all tours. */
export const MINI_TOURS: Record<string, TourStep[]> = {
  trips: [
    {
      id: 'trips-new',
      target: 'trips-new',
      title: 'Start a trip',
      body: 'Create a trip to keep its payments together. New payments are tagged with the active trip.',
    },
    {
      id: 'trips-active',
      target: 'trips-active',
      title: 'Active trip',
      body: 'This is the trip new payments go to. Tap it to see totals, or switch trips from a card.',
    },
  ],
  wallet: [
    {
      id: 'wallet-segments',
      target: 'wallet-segments',
      title: 'Holding and History',
      body: 'Holding is the cash you carry. History lists what you have paid.',
    },
    {
      id: 'wallet-add',
      target: 'wallet-add',
      title: 'Track a currency',
      body: 'Add the notes and coins you have, and Pay will only suggest what you can hand over.',
    },
  ],
  history: [
    {
      id: 'history-filter',
      target: 'history-filter',
      title: 'Filter by trip',
      body: 'Narrow the list to one trip, or see everything.',
    },
    {
      id: 'history-list',
      target: 'history-list',
      title: 'Your payments',
      body: 'Tap a payment to see its notes and change, or undo it to put the cash back.',
    },
  ],
  guide: [
    {
      id: 'guide-sheet',
      target: 'guide-sheet',
      title: 'Know your notes',
      body: 'Each note and coin is shown in its real colour, with tips on telling similar ones apart.',
    },
  ],
}
