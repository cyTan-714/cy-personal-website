import type { PendingClimb } from './pendingSession'
import type { HoldColour } from './tracker'

// Pip's boulder by the sea, where you log a bouldering session (Part 180)

// The rock has room for this many holds
const SPOTS = 5
const SHAPES = 3

export const MAX_ATTEMPTS = 100

// The colours poured over the painted hold. A problem without a hold colour gets a hold in the grey of the rock.
export const HOLD_PAINT: Record<HoldColour, string> = {
  red: '#f2503f',
  orange: '#fb8a26',
  yellow: '#ffcb2e',
  green: '#7cc62f',
  blue: '#3f92f4',
  purple: '#a566ea',
  pink: '#f765a8',
  black: '#4a4a52',
  white: '#ffffff',
}
export const NO_COLOUR = '#c9bfb5'

// The newest problems as holds on the rock, from the bottom up. The older ones make room, so a hold never gets smaller;
// a hold keeps its own shape while it moves down.
export function rockHolds(climbs: PendingClimb[]) {
  const first = Math.max(0, climbs.length - SPOTS)
  return climbs.slice(first).map((climb, spot) => ({
    id: climb.id,
    spot,
    shape: ((first + spot) % SHAPES) + 1,
    paint: climb.holdColour ? HOLD_PAINT[climb.holdColour] : NO_COLOUR,
    flash: climb.sent && climb.attempts === 1,
  }))
}
