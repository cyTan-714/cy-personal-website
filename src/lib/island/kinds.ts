import type { Sport } from '../activities'
import type { IslandPlace, SessionType } from '../tracker'

// What you do at each place of the island: the sessions that make it grow (Endpoints/IslandRules.cs in the
// API decides that; this is for the place's card and its start sheet). Pip's Home counts every session.
export type PlaceKind = { type: SessionType; sport?: Sport }

export const KINDS_AT: Record<Exclude<IslandPlace, 'home'>, PlaceKind[]> = {
  peaks: [{ type: 'bouldering' }, { type: 'hike' }],
  gym: [{ type: 'gym' }, { type: 'activity', sport: 'muayThai' }],
  bay: [{ type: 'activity', sport: 'swimming' }],
  circuit: [{ type: 'run' }, { type: 'activity', sport: 'cycling' }, { type: 'activity', sport: 'badminton' }],
}
