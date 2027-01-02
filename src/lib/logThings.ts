import { SPORTS, type Sport } from './activities'
import type { PendingSession } from './pendingSession'
import { kindName } from './tracker'

// The ten things you can pick up on "What are we logging?" (Part 177), in the order they hang and stand in. Your own
// activities are all behind Other, so there are always ten, however many you add.
const TYPES = ['gym', 'bouldering', 'run', 'hike'] as const
export type LogThing = (typeof TYPES)[number] | Sport
export const LOG_THINGS: readonly LogThing[] = [...TYPES, ...SPORTS]

export const thingName = (thing: LogThing) => {
  const type = TYPES.find((one) => one === thing)
  return kindName(type ? { type } : { type: 'activity', sport: thing as Sport })
}

// What the session in progress was picked as
export function thingOf({ type, activity }: PendingSession): LogThing {
  return TYPES.find((one) => one === type) ?? activity?.sport ?? 'other'
}
