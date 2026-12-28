import { sessionKind, type SessionListItem } from '../tracker'

// Where each kind of session happens on the island: its picture is the session's stop on History's trail
// (Part 145). They're the paintings Home already uses, by day and by night.
const PLACES: Partial<Record<string, string>> = {
  gym: 'size-gym-full',
  bouldering: 'size-peaks-full',
  run: 'size-circuit-full',
  swimming: 'size-bay-full',
  hike: 'forestTrail',
  badminton: 'badmintonCourt',
  yoga: 'yogaGarden',
  muayThai: 'muayThaiCorner',
  cycling: 'cyclingPath',
}

// Your own activities, and a day you only marked as trained, start from Pip's Home
export function stopPicture(session: SessionListItem) {
  const kind = sessionKind(session)
  return PLACES[kind === 'activity' ? (session.sport ?? '') : kind] ?? 'size-home-full'
}
