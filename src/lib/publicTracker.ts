import i18n from '../i18n'
import { apiFetch } from './api'
import {
  formatKg,
  type ActivityDay,
  type Equipment,
  type GradePyramid,
  type GradeSystem,
  type HoldColour,
  type ActivityRecord,
  type OnFootRecord,
  type SessionListItem,
  type SessionRecord,
  type SetValues,
  type StreakSummary,
  type Visibility,
} from './tracker'

// The public pages' data: the tracker page, from GET /api/public/tracker (PublicTrackerResponse in the
// API's PublicTrackerEndpoints.cs), which is the site owner's log worked out for whoever is looking;
// and the sessions shared at a place, from GET /api/places/{slug}/sessions.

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
// kudosCount and gaveKudos (whether you gave one) are missing from an API from before kudos.
// onFootRecords are a run's or hike's records, when it's shown in full (missing from an older API).
export type PublicSession = SessionListItem & {
  exercises: PublicExercise[]
  records: SessionRecord[]
  climbs: PublicClimb[]
  climbRecord: { grade: string; previousBest: string } | null
  kudosCount?: number
  gaveKudos?: boolean
  notesCount?: number // notes from members; missing when its owner switched them off, and for visitors
  onFootRecords?: OnFootRecord[]
  activityRecords?: ActivityRecord[] // a swim's or ride's, the same way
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

// The last session shown. Its start time and id are the cursor for the next page, so two sessions
// that started at the same moment never fall between pages.
export type Cursor = Pick<PublicSession, 'startedAt' | 'id'>

// The query for a page of sessions: ?before=…&beforeId=… for the ones older than `last`, and
// asVisitor=true for what visitors see. Empty for the first page of your own view.
function pageQuery(last: Cursor | undefined, asVisitor: boolean) {
  const query = new URLSearchParams()
  if (last) {
    query.set('before', last.startedAt)
    query.set('beforeId', String(last.id))
  }
  if (asVisitor) query.set('asVisitor', 'true')
  const text = query.toString()
  return text ? `?${text}` : ''
}

// The page. asVisitor asks for what visitors see, so a signed-in member can check what's public.
export const getPublicTracker = (asVisitor = false) =>
  apiFetch<PublicTracker>(`/api/public/tracker${asVisitor ? '?asVisitor=true' : ''}`)

// The sessions older than the last one on the page
export function getOlderSessions(last: Cursor, asVisitor = false) {
  return apiFetch<PublicFeed>(`/api/public/tracker/sessions${pageQuery(last, asVisitor)}`)
}

// Where a page's sessions are, for usePublicLog
export const trackerFeed = (page: PublicTracker) => page.feed

// ----- A member's page (/u/handle) -----

// Who a member's page is by: their display name (null shows "A member"), their handle, and whether
// they're the site's owner, whose page is /tracker. Never an email.
export type MemberProfile = {
  name: string | null
  handle: string
  isOwner: boolean
  avatar?: string | null // their picture's key (lib/avatars); missing from an older API
}

// A member's page (GET /api/u/{handle}): who it is, and the same page as the tracker's, worked out for
// whoever is looking. 404 when no member has that handle.
export type MemberPage = {
  member: MemberProfile
  page: PublicTracker
}

export const getMemberPage = (handle: string, asVisitor = false) =>
  apiFetch<MemberPage>(`/api/u/${encodeURIComponent(handle)}${asVisitor ? '?asVisitor=true' : ''}`)

export function getMemberOlderSessions(handle: string, last: Cursor, asVisitor = false) {
  return apiFetch<PublicFeed>(`/api/u/${encodeURIComponent(handle)}/sessions${pageQuery(last, asVisitor)}`)
}

export const memberFeed = (page: MemberPage) => page.page.feed

// ----- Kudos -----

// How many kudos a session has, and whether you gave one, as PUT and DELETE /api/sessions/{id}/kudos
// answer
export type KudosSummary = { count: number; gave: boolean }

export const giveKudos = (sessionId: number) => apiFetch<KudosSummary>(`/api/sessions/${sessionId}/kudos`, { method: 'PUT' })

export const takeKudos = (sessionId: number) => apiFetch<KudosSummary>(`/api/sessions/${sessionId}/kudos`, { method: 'DELETE' })

// The letters on someone's round picture: the first letter of their first two words, like "AR" for
// Aina Rahman. Null when they have no display name.
export function initialsOf(name: string | null) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? []
  if (words.length === 0) return null
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toLocaleUpperCase())
    .join('')
}

// ----- A place's page -----

// Who logged a session: their display name, never their email (null if they haven't set one),
// whether they're the site's owner, whose log is the tracker page, and their handle for a link to their
// page (null when they have none; missing from an older API), and their picture's key (lib/avatars)
export type SessionAuthor = {
  name: string | null
  isOwner: boolean
  handle?: string | null
  avatar?: string | null
}

// Where someone's name links to: the owner's log is the tracker page, a member with a handle has their
// own page, and anyone else has none (null)
export function authorPage(author: { isOwner: boolean; handle?: string | null }) {
  if (author.isOwner) return '/tracker'
  return author.handle ? `/u/${author.handle}` : null
}

// A session at a place, the same as in the tracker's feed, with who it's by
// isYours marks your own (never true for visitors); it's missing from an API from before Part 50.
export type PlaceSession = {
  session: PublicSession
  author: SessionAuthor
  isYours?: boolean
}

// The sessions at a place that the viewer may see, from everyone, newest first, a page at a time
// (PlaceSessionsResponse in the API's PlaceSessionEndpoints.cs). count is how many there are in all,
// by the same rule as the tracker page.
export type PlaceSessions = {
  viewer: Viewer
  count: number
  sessions: PlaceSession[]
  hasMore: boolean
}

// The first page of a place's sessions, or with `last`, the ones older than that session
export function getPlaceSessions(slug: string, asVisitor = false, last?: Cursor) {
  return apiFetch<PlaceSessions>(`/api/places/${encodeURIComponent(slug)}/sessions${pageQuery(last, asVisitor)}`)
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
