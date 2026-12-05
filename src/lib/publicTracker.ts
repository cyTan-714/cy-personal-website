import i18n from '../i18n'
import { apiFetch } from './api'
import {
  formatKg,
  type ActivityDay,
  type Equipment,
  type GradePyramid,
  type GradeSystem,
  type HoldColour,
  type SessionListItem,
  type SessionRecord,
  type SetValues,
  type StreakSummary,
  type Visibility,
} from './tracker'

// The public tracker page's data, from GET /api/public/tracker (PublicTrackerResponse in the API's
// PublicTrackerEndpoints.cs): the site owner's log, worked out for whoever is looking.

// Who the page was worked out for. A visitor gets the summary and public sessions; a member (anyone
// signed in) the community ones too, all of them in full. See SessionAccess.cs in the API.
export type Viewer = 'visitor' | 'member'

// The hardest grade ever sent, with Gear Loop's rough V and Font estimates for BUMP's dots
export type PublicSend = {
  system: GradeSystem
  grade: string
  approxV: string | null
  approxFont: string | null
  firstSentAt: string
}

// The best set of a record lift (bench press, squat or deadlift), and when it was first done
export type PublicLift = {
  exerciseId: number
  name: string
  weightKg: number
  reps: number
  doneAt: string
}

// An exercise in a session shown in full, with its done sets in order (for dumbbells, the weight of one)
export type PublicExercise = {
  exerciseId: number
  name: string
  equipment: Equipment
  sets: SetValues[]
}

// A problem in a session shown in full. A flash is a send on the first go.
export type PublicClimb = {
  grade: string
  attempts: number
  sent: boolean
  isFlash: boolean
  holdColour: HoldColour | null
}

// A session as the page shows it: its totals, like a session in your own list, and when it's shown
// in full, its exercises and sets or its problems, with the records it set. Never a note or a comment.
export type PublicSession = SessionListItem & {
  exercises: PublicExercise[]
  records: SessionRecord[]
  climbs: PublicClimb[]
  climbRecord: { grade: string; previousBest: string } | null
}

// A page of sessions, newest first. hasMore: there are older ones to load.
export type PublicFeed = {
  sessions: PublicSession[]
  hasMore: boolean
}

export type PublicTracker = {
  today: string // today in Malaysia, like "2026-12-05"
  viewer: Viewer
  weeklyTarget: number
  streak: StreakSummary
  activity: { from: string; to: string; sessions: number; days: ActivityDay[] }
  hardestSend: PublicSend | null
  lifts: PublicLift[] // in the order the page lists them: bench press, squat, deadlift
  pyramid: GradePyramid | null
  feed: PublicFeed
}

// The page. asVisitor asks for what visitors see, so a signed-in member can check what's public.
export const getPublicTracker = (asVisitor = false) =>
  apiFetch<PublicTracker>(`/api/public/tracker${asVisitor ? '?asVisitor=true' : ''}`)

// The sessions older than the last one on the page. Its start time and id are the cursor, so two
// sessions that started at the same moment never fall between pages.
export function getOlderSessions(last: Pick<PublicSession, 'startedAt' | 'id'>, asVisitor = false) {
  const query = new URLSearchParams({ before: last.startedAt, beforeId: String(last.id) })
  if (asVisitor) query.set('asVisitor', 'true')
  return apiFetch<PublicFeed>(`/api/public/tracker/sessions?${query}`)
}

// Whether the viewer sees a session in full: a public one for anyone, the others for members. The same
// rule as the API's SessionAccess.InFull, which has already left out the sessions they can't see.
export function shownInFull(visibility: Visibility, viewer: Viewer) {
  return visibility === 'public' || viewer === 'member'
}

// An exercise's sets, in short: "60 kg × 5, 5, 4" when the weight stays the same, "100 kg × 5,
// 105 kg × 3, 3" when it changes (each weight once, with the sets done at it), and "12, 12, 10 reps"
// when there's no weight, as with pull-ups
export function describeSetValues(sets: SetValues[]) {
  if (sets.length === 0) return ''
  if (sets.every((set) => set.weightKg === 0)) {
    return i18n.t('publicTracker.repsOnly', { reps: sets.map((set) => set.reps).join(', ') })
  }
  // Sets in a row at the same weight go together
  const runs: { weightKg: number; reps: number[] }[] = []
  for (const set of sets) {
    const run = runs.at(-1)
    if (run && run.weightKg === set.weightKg) run.reps.push(set.reps)
    else runs.push({ weightKg: set.weightKg, reps: [set.reps] })
  }
  return runs.map((run) => `${formatKg(run.weightKg)} kg × ${run.reps.join(', ')}`).join(', ')
}
