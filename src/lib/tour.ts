// The first-time tour: Pip's welcome to the island (Part 140), a question (what do you train?) and then a few cards
// on what the tracker does.
// It shows once, over Home, for a new member; whether you've seen it is kept on this browser only, so
// the API needs nothing new. Once you've logged a session Home stops offering it anyway (showWelcome).

// What you train, from the tour's question. It only picks which cards you see and isn't saved.
export type Training = 'gym' | 'boulder' | 'both'

export type TourCard = 'gym' | 'boulder' | 'when' | 'progress' | 'share' | 'settings'

const ALL_CARDS: readonly TourCard[] = ['gym', 'boulder', 'when', 'progress', 'share', 'settings']

// The cards for what you train: a climber skips the gym card and the reverse. Before you've answered,
// all of them (that's how many dots the question shows).
export function tourCards(training: Training | null): TourCard[] {
  return ALL_CARDS.filter((card) => !((card === 'gym' && training === 'boulder') || (card === 'boulder' && training === 'gym')))
}

// Everything in the order you see it. The cards count from 1; the welcome and the question come before them.
export type TourStep = 'welcome' | 'question' | TourCard
export const tourSteps = (training: Training | null): TourStep[] => ['welcome', 'question', ...tourCards(training)]

const SEEN_KEY = 'cy-tracker-tour-seen'

// Whether this browser has seen the tour. If localStorage can't be read (some private modes block it),
// say yes: better to miss the tour than to show it on every visit.
export function tourSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) !== null
  } catch {
    return true
  }
}

// Skip, Start tracking or Set up my week: any way out of the tour counts as seen
export function markTourSeen() {
  try {
    localStorage.setItem(SEEN_KEY, new Date().toISOString())
  } catch {
    // Nowhere to keep it: the tour may show again next visit, which is harmless
  }
}
