import type { IslandPlace, IslandSize } from '../tracker'

export const SIZES = ['starter', 'medium', 'full'] as const satisfies readonly IslandSize[]

// The number of sessions each place grows at. The API decides it (Endpoints/IslandRules.cs), and the island and its
// cards only follow the API's answer. These are for explaining the rules, so change them together.
type GrowsAt = { medium: number; full: number }
const ZONE: GrowsAt = { medium: 10, full: 30 }

export const GROWS_AT: Record<IslandPlace, GrowsAt> = { peaks: ZONE, gym: ZONE, home: { medium: 25, full: 100 }, bay: ZONE, circuit: ZONE }
