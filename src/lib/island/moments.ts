import type { TFunction } from 'i18next'
import { exerciseName } from '../builtInNames'
import {
  daysBetween,
  gradeLabel,
  localDay,
  sportRecords,
  type Dashboard,
  type HiddenPlace,
  type Island,
  type IslandPlace,
  type IslandUnlock,
  type SavedSession,
} from '../tracker'
import { PLACES } from './map'

// What Pip shows you on the island (Part 137): a hidden place that opened, a building that grew, or a cheer for
// the session you just saved. The API says what opened and hasn't been shown yet (island.unseen); this picks
// what comes next and what Pip says about it. hooks/useIslandMoments plays it.

export type Moment = {
  key: string // the same moment keeps its key, so drawing again doesn't start it over
  place: IslandPlace | null // where to look; null for the whole island
  found: HiddenPlace | null
  unlocks: IslandUnlock[] // what appears; none for a cheer
  line: string // what Pip says
}

// A session you just saved, for Pip's cheer when it didn't open anything
export type Trained = {
  place: IslandPlace
  record: string | null // Pip's line about a new record
  thisWeek: boolean // it's part of this week, so it may have finished it
}

// A hidden place, and the place of the island it's shown from
const HIDDEN_AT: Record<HiddenPlace, IslandPlace> = {
  forestTrail: 'peaks',
  waterfall: 'peaks',
  lookout: 'peaks',
  campsite: 'bay',
  muayThaiCorner: 'gym',
  yogaGarden: 'home',
  cyclingPath: 'circuit',
  badmintonCourt: 'circuit',
}
const HIDDEN = Object.keys(HIDDEN_AT) as HiddenPlace[]

// More than this many at once, like after importing old runs, are shown together on the whole island
const ONE_BY_ONE = 2

const growthsOf = (place: IslandPlace): IslandUnlock[] => [`${place}Medium`, `${place}Full`]

// The island as it looked before what's waiting opened, so it can change in front of you
export function before(island: Island, waiting: IslandUnlock[]): Island {
  if (waiting.length === 0) return island
  const found = island.found.filter((name) => !waiting.includes(name))
  return {
    ...island,
    found,
    toFind: island.toFind + island.found.length - found.length,
    places: island.places.map((one) => {
      const [medium, full] = growthsOf(one.place)
      if (!waiting.includes(medium) && !waiting.includes(full)) return one
      // nextAt is where it is now: any moment
      return { ...one, size: waiting.includes(medium) ? 'starter' : 'medium', nextAt: one.sessions }
    }),
  }
}

// Whether everything this island has ever opened is still waiting: a member's first look at an island that
// their earlier sessions built
function isFirstLook(island: Island, waiting: IslandUnlock[]) {
  const grown = island.places.reduce((count, { size }) => count + { starter: 0, medium: 1, full: 2 }[size], 0)
  return waiting.length === island.found.length + grown
}

// What to show next. Something that opened or grew comes before a cheer, and after it there's no cheer.
export function nextMoment(t: TFunction, dashboard: Dashboard, waiting: IslandUnlock[], trained: Trained | null): Moment | null {
  const { island } = dashboard
  if (!island) return null
  const found = HIDDEN.filter((name) => waiting.includes(name))
  const grown = PLACES.filter((place) => growthsOf(place).some((unlock) => waiting.includes(unlock)))

  if (found.length + grown.length > ONE_BY_ONE) {
    const line = isFirstLook(island, waiting) ? t('tracker.island.moments.firstLook') : t('tracker.island.moments.many')
    return { key: 'many', place: null, found: null, unlocks: waiting, line }
  }
  if (found.length > 0) {
    const [name] = found
    const line = t('tracker.island.moments.found', { place: t(`tracker.island.hidden.${name}`) })
    return { key: name, place: HIDDEN_AT[name], found: name, unlocks: [name], line }
  }
  if (grown.length > 0) {
    const [place] = grown
    // grown twice since you last looked: it goes straight to how it is now
    const unlocks = growthsOf(place).filter((unlock) => waiting.includes(unlock))
    return { key: unlocks.join(), place, found: null, unlocks, line: t(place === 'home' ? 'tracker.island.moments.homeGrew' : 'tracker.island.moments.grew') }
  }
  if (trained) return { key: 'cheer', place: trained.place, found: null, unlocks: [], line: cheerLine(t, dashboard, trained) }
  return null
}

function cheerLine(t: TFunction, { island, thisWeek }: Dashboard, trained: Trained) {
  if (island?.places.find((one) => one.place === 'home')?.sessions === 1) return t('tracker.island.moments.first')
  if (trained.record) return trained.record
  // exactly the target: this session was the one that reached it
  if (trained.thisWeek && thisWeek.sessions === thisWeek.target) return t('tracker.island.moments.week')
  return t('tracker.island.moments.nice')
}

// Pip's line about the records a session set, or null without any
export function recordLine(t: TFunction, saved: SavedSession): string | null {
  if (saved.type === 'bouldering') {
    return saved.climbRecord && t('tracker.island.moments.grade', { grade: gradeLabel(t, saved.gradeSystem ?? 'bumpDots', saved.climbRecord.grade) })
  }
  const names = [
    ...saved.records.map((record) => exerciseName(record.exerciseId, record.name)),
    ...sportRecords(saved).map((record) => t(`tracker.foot.records.${record.kind}`)),
  ]
  if (names.length === 0) return null
  return names.length === 1 ? t('tracker.island.moments.record', { what: names[0] }) : t('tracker.island.moments.records', { count: names.length })
}

// ----- From the saved screen to the island -----

// What "See your island" sends along with the link (the page's state, like with() on a Laravel redirect)
export type JustSaved = { startedAt: string; record: string | null }

export function readJustSaved(state: unknown): JustSaved | null {
  const saved = (state as { justSaved?: JustSaved } | null)?.justSaved
  return typeof saved?.startedAt === 'string' ? saved : null
}

export const isThisWeek = (startedAt: string, { thisWeek }: Dashboard) => localDay(new Date(startedAt)) >= thisWeek.from

// ----- Coming back -----

// Nothing logged yet: Pip asks for a first session, and the button for it glows (Part 140). An API from before
// Part 134 doesn't say, so then nothing does.
export const isFirst = ({ island }: Dashboard) => island !== undefined && island.places.every((one) => one.sessions === 0)

const BREAK_DAYS = 14

// Whether your last session was two weeks ago or more. Pip is only happy to see you: how long it was is never said.
export function isBack({ today, recentSessions }: Dashboard) {
  const [last] = recentSessions
  return last !== undefined && daysBetween(localDay(new Date(last.startedAt)), today) >= BREAK_DAYS
}
