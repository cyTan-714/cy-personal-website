import type { Sport } from '../activities'
import type { IslandPlace, SessionType } from '../tracker'

// What you do at each place of the island: the sessions that make it grow (Endpoints/IslandRules.cs in the
// API decides that; this is for the place's card and its start sheet). Pip's Home counts every session.
export type PlaceKind = { type: SessionType; sport?: Sport }

// The places with a start sheet of their own
export type LogPlace = Exclude<IslandPlace, 'home'>

export const KINDS_AT: Record<LogPlace, PlaceKind[]> = {
  peaks: [{ type: 'bouldering' }, { type: 'hike' }],
  gym: [{ type: 'gym' }, { type: 'activity', sport: 'muayThai' }],
  bay: [{ type: 'activity', sport: 'swimming' }],
  circuit: [{ type: 'run' }, { type: 'activity', sport: 'cycling' }, { type: 'activity', sport: 'badminton' }],
}

// Where a kind of session belongs. Yoga, your own activities and "I trained today" are at Pip's Home.
export function placeOf(type: SessionType, sport?: Sport | null): IslandPlace {
  for (const place of ['peaks', 'gym', 'bay', 'circuit'] as const) {
    if (KINDS_AT[place].some((kind) => kind.type === type && (type !== 'activity' || kind.sport === sport))) return place
  }
  return 'home'
}
