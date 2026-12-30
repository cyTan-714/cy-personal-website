import type { TFunction } from 'i18next'
import i18n from '../i18n'
import { SPORTS, gamesWon, type ActivityDetails, type ActivityParts, type Effort, type OwnActivity, type Sport } from './activities'
import { apiFetch } from './api'
import { starterName } from './builtInNames'
import { parseDay } from './stats'
import type { KudosGiver } from './feed'

// The exercise tracker's API calls and the shapes of their data. Each type matches a
// record in the API's Endpoints folder; the API sends its fixed choices as lowercase words.

export const MUSCLES = ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'forearms', 'core'] as const
export type Muscle = (typeof MUSCLES)[number]

export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'other'] as const
export type Equipment = (typeof EQUIPMENT)[number]

// Who can see a session, from the most private to the most open: only you; signed-in members, in full;
// everyone sees the totals while members see it in full ("Public summary"); or everyone, in full. The
// API decides who gets what (SessionAccess.cs), so the site only offers the choice.
export const VISIBILITIES = ['private', 'community', 'summary', 'public'] as const
export type Visibility = (typeof VISIBILITIES)[number]

// An exercise from the built-in list or one of your own. weightStep is what the + kg
// button adds: its own step when hasOwnStep, otherwise the default for its equipment.
export type Exercise = {
  id: number
  name: string
  muscle: Muscle | null
  equipment: Equipment
  isOwn: boolean
  weightStep: number
  hasOwnStep: boolean
}

// What you send to add an exercise of your own, or to change one
export type SaveExercise = {
  name: string
  muscle: Muscle | null
  equipment: Equipment
}

// A workout in your list. lastDoneAt is when its latest session started (UTC), or null. cover is
// its picture's key (lib/workoutCovers.ts), null for none; an API from before covers leaves it out.
export type WorkoutListItem = {
  id: number
  name: string
  isStarter: boolean
  exerciseNames: string[]
  lastDoneAt: string | null
  cover?: string | null
}

export type WorkoutExercise = {
  exerciseId: number
  name: string
  muscle: Muscle | null
  equipment: Equipment
}

export type Workout = {
  id: number
  name: string
  isStarter: boolean
  exercises: WorkoutExercise[]
  cover?: string | null
}

// What you send to create a workout or save one: its name and exercises in order, and its cover.
// Leaving cover out keeps the one it has; '' takes it away.
export type SaveWorkout = {
  name: string
  exerciseIds: number[]
  cover?: string
}

// Push, Pull or Leg day as a template, to start a new workout from (GET /api/workouts/starters)
export type StarterTemplate = {
  name: string
  exercises: WorkoutExercise[]
  cover?: string
}

// Whether the workout form still holds exactly this template: same name, same exercises, same order
export function matchesStarter(template: StarterTemplate, name: string, exerciseIds: number[]) {
  return (
    (name.trim() === template.name || name.trim() === starterName(template.name)) &&
    exerciseIds.length === template.exercises.length &&
    template.exercises.every((exercise, index) => exercise.exerciseId === exerciseIds[index])
  )
}

// weeklyTarget: how many sessions a week you're aiming for, of every kind together.
// setUp: whether you've saved the first-time setup; sending true marks it saved. An API from before
// it leaves it out.
export type TrackerSettings = {
  restTimerOn: boolean
  restSeconds: number
  defaultVisibility: Visibility
  barbellStep: number
  dumbbellStep: number
  machineStep: number
  weeklyTarget: number
  setUp?: boolean
  // Whether the weekly coach's note is on (Part 110). Only GET sends it; it's saved on its own endpoint
  // (lib/coachNote). Missing from an API older than Part 109, and then Settings leaves the switch out.
  coachNoteOn?: boolean
  // Whether other members can leave notes on your sessions. Missing from an API from before Part 161.
  notesOn?: boolean
}

export const getExercises = () => apiFetch<Exercise[]>('/api/exercises')

export const createExercise = (exercise: SaveExercise) =>
  apiFetch<Exercise>('/api/exercises', { method: 'POST', body: exercise })

export const updateExercise = (id: number, exercise: SaveExercise) =>
  apiFetch<Exercise>(`/api/exercises/${id}`, { method: 'PUT', body: exercise })

// null goes back to the default step for the exercise's equipment
export const setExerciseStep = (id: number, weightStep: number | null) =>
  apiFetch<Exercise>(`/api/exercises/${id}/step`, { method: 'PUT', body: { weightStep } })

// The first call also sets up your account: default settings, and Push, Pull and Leg days
export const getWorkouts = () => apiFetch<WorkoutListItem[]>('/api/workouts')

export const getWorkout = (id: number) => apiFetch<Workout>(`/api/workouts/${id}`)

export const createWorkout = (workout: SaveWorkout) =>
  apiFetch<Workout>('/api/workouts', { method: 'POST', body: workout })

export const updateWorkout = (id: number, workout: SaveWorkout) =>
  apiFetch<Workout>(`/api/workouts/${id}`, { method: 'PUT', body: workout })

// The template names come in English, like the built-in exercises, and are shown with starterName; a
// workout started from one is named in the reader's language (WorkoutEdit)
export const getStarterWorkouts = () => apiFetch<StarterTemplate[]>('/api/workouts/starters')

export const deleteWorkout = (id: number) => apiFetch<void>(`/api/workouts/${id}`, { method: 'DELETE' })

// Every one of your workouts' ids, in the new order
export const reorderWorkouts = (workoutIds: number[]) =>
  apiFetch<void>('/api/workouts/order', { method: 'PUT', body: { workoutIds } })

export const getSettings = () => apiFetch<TrackerSettings>('/api/settings')

export const saveSettings = (settings: TrackerSettings) =>
  apiFetch<TrackerSettings>('/api/settings', { method: 'PUT', body: settings })

// The sizes the − and + buttons go through for a weight step, in kg
export const STEP_SIZES = [0.5, 1, 1.25, 2, 2.5, 5, 10]

// The next size up (1) or down (-1) from a step, or null at the end of the list.
// The step itself doesn't have to be in the list: the API allows anything from 0.25 to 50.
export function nextStepSize(step: number, direction: 1 | -1): number | null {
  if (direction === 1) {
    return STEP_SIZES.find((size) => size > step) ?? null
  }
  return STEP_SIZES.findLast((size) => size < step) ?? null
}

// The rest lengths to pick from, in seconds
export const REST_OPTIONS = [60, 90, 120, 180]

// 90 becomes "1:30"
export function formatRest(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// 2.5 stays "2.5", 1.25 stays "1.25", and 2.50 from the database becomes "2.5"
export function formatKg(kg: number) {
  return kg.toLocaleString(i18n.language, { maximumFractionDigits: 2 })
}

// A set in short: "82.5 kg × 5", or "× 12" for a bodyweight set, which is saved as 0 kg
export function shortSet(weightKg: number, reps: number) {
  return weightKg > 0 ? i18n.t('tracker.log.setText', { weight: formatKg(weightKg), reps }) : `× ${reps}`
}

// A time from the API (UTC) as a short day in your own time zone, like "Sat, Nov 28"
export function formatDay(isoDateTime: string) {
  return new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(isoDateTime),
  )
}

// A day from the API without a time, like "2026-12-03", as a short day like "Thu, Dec 3".
// It's read as that day where you are, so it never moves to the day before.
export function formatDate(day: string, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat(i18n.language, options).format(parseDay(day))
}

// A Date as a day in your own time zone, like "2026-12-03"
export function localDay(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// The day `count` days after a day: "2026-12-03" plus 3 is "2026-12-06". A negative count goes back.
export function addDays(day: string, count: number) {
  const date = parseDay(day)
  date.setDate(date.getDate() + count) // carries across months and years on its own
  return localDay(date)
}

// Whole days from one day to another: "2026-12-01" to "2026-12-03" is 2
export function daysBetween(from: string, to: string) {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000)
}

// "Today", "Yesterday", or a short day like "Sat, Nov 28", for a time from the API (UTC) or
// a day without a time ("2026-12-03")
export function dayLabel(value: string) {
  const isDay = /^\d{4}-\d{2}-\d{2}$/.test(value)
  const day = isDay ? value : localDay(new Date(value))
  const now = new Date()
  if (day === localDay(now)) return i18n.t('tracker.log.today')
  now.setDate(now.getDate() - 1)
  if (day === localDay(now)) return i18n.t('tracker.log.yesterday')
  return isDay ? formatDate(value) : formatDay(value)
}

// "Biceps · Dumbbell", or just "Cable" for one of your own exercises without a group
export function describeExercise(t: TFunction, exercise: { muscle: Muscle | null; equipment: Equipment }) {
  const equipment = t(`tracker.equipment.${exercise.equipment}`)
  return exercise.muscle ? `${t(`tracker.muscles.${exercise.muscle}`)} · ${equipment}` : equipment
}

// ----- Sessions -----

export type SetValues = {
  weightKg: number
  reps: number
}

// Your best set of an exercise before this session, and when its session started
export type BestSet = {
  weightKg: number
  reps: number
  doneAt: string
}

// One exercise in a new session's starting point: last time's sets (empty the first
// time), your best set so far, and what the + kg button adds
export type DraftExercise = {
  exerciseId: number
  name: string
  muscle: Muscle | null
  equipment: Equipment
  weightStep: number
  lastTime: SetValues[]
  lastDoneAt: string | null
  best: BestSet | null
}

// A new session's starting point. restSeconds is null when the rest timer is off.
export type SessionDraft = {
  workoutId: number
  title: string
  visibility: Visibility
  restSeconds: number | null
  exercises: DraftExercise[]
}

// What the site sends to save a session, logged live or added afterwards.
// endedAt is null when the length isn't known. A gym session has exercises (and no place or
// climbs); a bouldering session has a place, its grade system and climbs (and no exercises).
export type SaveSession = {
  clientId: string
  type: SessionType
  workoutId: number | null
  title: string
  startedAt: string
  endedAt: string | null
  visibility: Visibility
  note: string | null
  exercises: {
    exerciseId: number
    note: string | null
    sets: (SetValues & { done: boolean })[]
  }[]
  placeId: number | null
  gradeSystem: GradeSystem | null
  climbs: {
    grade: string
    attempts: number
    sent: boolean
    holdColour: HoldColour | null
    note: string | null
  }[]
  // A run's or hike's (left out for the others): its distance in metres and its climb in metres (null
  // when you don't know it). One from a GPX file also sends every point of its route, and the API then
  // works out the distance and climb from the route itself.
  distanceM?: number | null
  elevationGainM?: number | null
  route?: RoutePoint[] | null
  // Another sport's: which one, the activity of your own when it's "other", how hard it was and the
  // sport's own details. A swim's or ride's distance and climb use the two above.
  sport?: Sport
  ownActivityId?: number | null
  effort?: Effort | null
  details?: ActivityDetails | null
}

// One point of a route, the way the API takes it: [latitude, longitude, height in metres, seconds since
// the start]. The height and the time are null when the file has none.
export type RoutePoint = [number, number, number | null, number | null]

// The kinds of run and hike records, the way the API names them
export const ON_FOOT_KINDS = ['fastest1k', 'fastest5k', 'fastest10k', 'longestRun', 'longestHike', 'biggestClimb'] as const
export type OnFootKind = (typeof ON_FOOT_KINDS)[number]

// A run or hike record: a fastest 1K, 5K or 10K (value and previous in seconds), the longest run or
// hike, or the biggest climb (in metres). Like the gym's, the first of each kind isn't a record.
export type OnFootRecord = {
  kind: OnFootKind
  value: number
  previous: number
}

// A swim or ride record, in metres: the longest of each. The first one isn't a record here either.
export type ActivityRecordKind = 'longestSwim' | 'longestRide'
export type ActivityRecord = {
  kind: ActivityRecordKind
  value: number
  previous: number
}

// The records that aren't a set or a grade: a run's, a hike's, a swim's or a ride's
export type SportRecord = OnFootRecord | ActivityRecord

// An exercise where the session beat your best from earlier sessions
export type SessionRecord = {
  exerciseId: number
  name: string
  weightKg: number
  reps: number
  previousWeightKg: number
  previousReps: number
}

// The parts of a saved session this site uses (the API sends more). For bouldering,
// climbRecord is set when the hardest send beat everything you'd sent before ("First 7 dots").
export type SavedSession = ActivityParts & {
  id: number
  type: SessionType
  title: string
  startedAt: string
  endedAt: string | null
  visibility: Visibility
  setsDone: number
  volumeKg: number
  records: SessionRecord[]
  place: { id: number; slug: string; name: string; branch: string | null } | null
  gradeSystem: GradeSystem | null
  sends: number
  flashes: number
  hardestSend: string | null
  climbRecord: { grade: string; previousBest: string } | null
  // A run's or hike's distance and climb in metres, whether it has a route, and the run and hike
  // records it set. Missing from an API from before runs and hikes.
  distanceM?: number | null
  elevationGainM?: number | null
  hasRoute?: boolean
  onFootRecords?: OnFootRecord[]
  activityRecords?: ActivityRecord[] // a swim's or ride's; missing from an API from before Part 127
}

// A session in a list: its totals, without the sets or problems
// Why a search found a session, when its title doesn't say it already: an exercise with its heaviest set, the
// place, your own activity, or the piece of a note around the word
export type SessionMatch = {
  kind: 'exercise' | 'place' | 'activity' | 'note'
  text: string
  weightKg: number | null
  reps: number | null
}

export type SessionListItem = ActivityParts & {
  id: number
  type: SessionType
  title: string
  startedAt: string
  endedAt: string | null
  visibility: Visibility
  exerciseCount: number
  setsDone: number
  volumeKg: number
  place: SavedSession['place']
  gradeSystem: GradeSystem | null
  climbCount: number
  sends: number
  flashes: number
  hardestSend: string | null
  // How many personal records the session set (the API works it out the same way as the session's
  // own page). Optional, because an API from before it was added leaves it out: then no badge shows.
  recordCount?: number
  // A run's or hike's distance and climb in metres (null for the others, or a climb you didn't give)
  distanceM?: number | null
  elevationGainM?: number | null
  // A run's or hike's outline: in your own lists, the whole route as one piece, for the small picture
  // in History; on other people's pages, the pieces they may see (cut by privacy zones), only when the
  // session is shown in full. Null without a route; missing from an older API.
  routeOutline?: RoutePiece[] | null
  // Only in a search's answer (Part 144)
  match?: SessionMatch | null
}

export type SessionComment = {
  id: number
  text: string
  createdAt: string
}

// A saved session with everything in it: a gym session's exercises and sets (isRecord marks the
// set that beat your best), or a bouldering session's problems, and its comments, oldest first
export type SessionDetail = SavedSession & {
  clientId: string
  workoutId: number | null
  note: string | null
  exercises: {
    exerciseId: number
    name: string
    equipment: Equipment
    note: string | null
    sets: (SetValues & { done: boolean; isRecord: boolean })[]
  }[]
  climbs: {
    grade: string
    attempts: number
    sent: boolean
    isFlash: boolean
    holdColour: HoldColour | null
    note: string | null
  }[]
  comments: SessionComment[]
  // Who gave it kudos, oldest first, by display name and handle (never an email). Missing from an API
  // from before kudos.
  kudos?: KudosGiver[]
}

// What the site sends to change a saved session: the same as saving it, without the parts
// that can't change (the clientId, the workout and the type)
export type EditSession = Omit<SaveSession, 'clientId' | 'type' | 'workoutId' | 'sport'>

// For a session added afterwards, `before` is its start time, so "last time" means the
// last session before it
export const getDraft = (workoutId: number, before?: string) =>
  apiFetch<SessionDraft>(`/api/workouts/${workoutId}/draft${before ? `?before=${encodeURIComponent(before)}` : ''}`)

// Sending the same clientId twice is safe: the API answers with the session it saved the first time
export const saveSession = (session: SaveSession) =>
  apiFetch<SavedSession>('/api/sessions', { method: 'POST', body: session })

// Your sessions, newest first, 20 at a time: all of them, or only one kind. For the next
// page, pass the last one you have: the API carries on from its start time, and its id settles two
// that started at the same moment.
export function getSessions(kind: SessionKind | null = null, last?: { startedAt: string; id: number }, find: SessionFind = {}) {
  const query = findQuery(kind, find)
  query.set('limit', '20')
  if (last) {
    query.set('before', last.startedAt)
    query.set('beforeId', String(last.id))
  } else if (find.before) {
    query.set('before', find.before)
  }
  return apiFetch<SessionListItem[]>(`/api/sessions?${query}`)
}

// What narrows History down, beside the kind (Part 144)
export type SessionFind = {
  text?: string // what you typed: every word has to be somewhere in the session
  names?: string[] // built-in exercises whose name in your language fits it, as they're stored (lib/sessionSearch)
  before?: string // only sessions from before this moment
}

function findQuery(kind: SessionKind | null, { text, names = [] }: SessionFind) {
  const query = new URLSearchParams()
  if (kind) query.set(isSport(kind) ? 'sport' : 'type', kind)
  if (text) query.set('q', text)
  for (const name of names) query.append('name', name)
  return query
}

// A month with sessions in it: { month: "2026-12", count: 11 }
export type MonthCount = { month: string; count: number }

// How many sessions each month has where you are, newest first. Months without any are left out.
export function getSessionMonths(kind: SessionKind | null, find: SessionFind = {}) {
  const query = findQuery(kind, find)
  query.set('zone', Intl.DateTimeFormat().resolvedOptions().timeZone)
  return apiFetch<MonthCount[]>(`/api/sessions/months?${query}`)
}

// The kinds of session you've logged, the most logged first
export async function getSessionKinds(): Promise<SessionKind[]> {
  const kinds = await apiFetch<{ type: SessionType; sport: Sport | null; count: number }[]>('/api/sessions/kinds')
  return kinds.map(({ type, sport }) => (type === 'activity' ? (sport ?? 'other') : type))
}

export const getSession = (id: number) => apiFetch<SessionDetail>(`/api/sessions/${id}`)

// One kilometre of a route: 1000 m, or less for the bit after the last whole kilometre. Seconds is
// null when the route has no times; climbM is 0 when it has no heights.
export type RouteSplit = {
  distanceM: number
  seconds: number | null
  climbM: number
}

// Your own run's or hike's route for its map: the saved points (thinned to about one every few metres,
// so a few hundred), its km splits, and how many points the file had when it was sent
export type SessionRoute = {
  points: RoutePoint[]
  splits: RouteSplit[]
  sentPoints: number
}

// 404 when the session has no route (added by hand) or isn't yours
export const getRoute = (id: number) => apiFetch<SessionRoute>(`/api/sessions/${id}/route`)

// A stretch of a route that others see, as [latitude, longitude] points. Others get a list of these:
// one when nothing is cut, more when a privacy zone cuts the middle out, none when all of it is hidden.
export type RoutePiece = [number, number][]

// One of your routes cut the way everyone else gets it, by your privacy zones as they are now
export const getRouteForOthers = (id: number) => apiFetch<{ pieces: RoutePiece[] }>(`/api/sessions/${id}/route/others`)

// A place hidden from your routes when others see them, like home. lat and lon are where you put it;
// the API moves the gap's middle a little at random and never sends that.
export type PrivacyZone = { id: number; name: string; lat: number; lon: number; radiusM: number }
export type PrivacyZones = { hideRouteEnds: boolean; zones: PrivacyZone[] }
// The API allows this many zones each
export const MAX_ZONES = 10

export const getPrivacyZones = () => apiFetch<PrivacyZones>('/api/privacy-zones')

export const addPrivacyZone = (zone: { name: string; lat: number; lon: number; radiusM: number }) =>
  apiFetch<PrivacyZone>('/api/privacy-zones', { method: 'POST', body: zone })

export const deletePrivacyZone = (id: number) => apiFetch<void>(`/api/privacy-zones/${id}`, { method: 'DELETE' })

// Hide or show the first and last 200 m of your routes to others. The answer is your zones again.
export const saveRouteEnds = (hideRouteEnds: boolean) =>
  apiFetch<PrivacyZones>('/api/privacy-zones/settings', { method: 'PUT', body: { hideRouteEnds } })

// The exercises and sets, or the climbs, replace the old ones
export const updateSession = (id: number, session: EditSession) =>
  apiFetch<SessionDetail>(`/api/sessions/${id}`, { method: 'PUT', body: session })

export const setSessionVisibility = (id: number, visibility: Visibility) =>
  apiFetch<void>(`/api/sessions/${id}/visibility`, { method: 'PUT', body: { visibility } })

// What you say you did with "I trained today": the kind of session, which sport when it's another sport,
// and which of your own activities. Null is something you'd rather not name.
export type TrainedAs = { type: Exclude<SessionType, 'trained'>; sport: Sport | null; ownActivity: OwnActivity | null } | null

// "I trained today": what you did, with no details. Without a day it's today; clientId works as for any
// session, so sent twice it's saved once. The API refuses (409, with the sessionId) a day that has a session.
export const saveTrained = (clientId: string, as: TrainedAs, date?: string) =>
  apiFetch<SessionDetail>('/api/sessions/trained', {
    method: 'POST',
    body: { clientId, date, activity: as && { type: as.type, sport: as.sport, ownActivityId: as.ownActivity?.id } },
  })

export const deleteSession = (id: number) => apiFetch<void>(`/api/sessions/${id}`, { method: 'DELETE' })

export const addComment = (sessionId: number, text: string) =>
  apiFetch<SessionComment>(`/api/sessions/${sessionId}/comments`, { method: 'POST', body: { text } })

export const deleteComment = (sessionId: number, commentId: number) =>
  apiFetch<void>(`/api/sessions/${sessionId}/comments/${commentId}`, { method: 'DELETE' })

// What a saved session was: its type, or for an "I trained today" what you said you did
export function sessionKind(session: { type: SessionType; trainedAs?: SessionType | null }): SessionType {
  return session.trainedAs ?? session.type
}

// A kind of session in the reader's language: "Gym", "Run", "Badminton", or your own activity's name
export function kindName(kind: { type: SessionType; sport?: Sport | null; ownActivity?: OwnActivity | null }) {
  switch (kind.type) {
    case 'gym':
      return i18n.t('tracker.log.gym')
    case 'bouldering':
      return i18n.t('tracker.log.bouldering')
    case 'run':
      return i18n.t('tracker.foot.run')
    case 'hike':
      return i18n.t('tracker.foot.hike')
    case 'activity':
      return kind.ownActivity?.name ?? i18n.t(`tracker.activity.names.${kind.sport ?? 'other'}`)
    case 'trained':
      return i18n.t('tracker.activity.trained')
  }
}

// A saved session's title. An "I trained today" has none of its own, so it's called what you did.
export function sessionTitle(session: Pick<ActivityParts, 'sport' | 'ownActivity' | 'trainedAs'> & { type: SessionType; title: string }) {
  return session.type === 'trained' ? kindName({ ...session, type: sessionKind(session) }) : session.title
}

// The parts of a saved session's line under its title in a list, shown with " · " between them:
// "Today", "52 min", "Public" for the gym, a run, a hike or another sport; "Wed, Dec 2", "BUMP Bouldering · Jaya One",
// "Public summary" for bouldering
export function sessionMeta(session: SessionListItem) {
  const parts = [dayLabel(session.startedAt)]
  if (session.type === 'bouldering' && session.place) parts.push(placeName(session.place))
  if (session.type !== 'bouldering' && session.endedAt) parts.push(formatMinutes(minutesBetween(session.startedAt, session.endedAt)))
  parts.push(i18n.t(`tracker.visibility.${session.visibility}`))
  return parts
}

// A saved session's number for the right of its row: "4.7 t" lifted (or "9 sets" without weights),
// "12 sends", "5.0 km", or another sport's own ("2 of 3 won")
export function sessionNumber(session: SessionListItem) {
  if (session.type === 'bouldering') return i18n.t('tracker.bouldering.sendCount', { count: session.sends })
  if (isOnFoot(session.type)) return formatDistance(session.distanceM ?? 0)
  if (session.type === 'activity') return activityNumber(session)
  if (session.type === 'trained') return ''
  return session.volumeKg > 0 ? formatVolume(session.volumeKg) : i18n.t('tracker.log.setCount', { count: session.setsDone })
}

// The same rule as the API's GymHistory.IsRecord: heavier than your earlier best, or as heavy
// for more reps. The first time you do an exercise doesn't count, as there's nothing to beat.
export function isRecord(weightKg: number, reps: number, earlierBest: BestSet | null) {
  return (
    earlierBest !== null &&
    (weightKg > earlierBest.weightKg || (weightKg === earlierBest.weightKg && reps > earlierBest.reps))
  )
}

// Weight × reps, with a dumbbell weight counted twice, one in each hand (like the API)
export function setVolume(weightKg: number, reps: number, equipment: Equipment) {
  return weightKg * reps * (equipment === 'dumbbell' ? 2 : 1)
}

// 4743 becomes "4.7 t" and 862.5 becomes "863 kg"
export function formatVolume(kg: number) {
  if (kg >= 1000) {
    const tonnes = (kg / 1000).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    return i18n.t('tracker.volumeTonnes', { value: tonnes })
  }
  return i18n.t('tracker.volumeKg', { value: Math.round(kg).toLocaleString(i18n.language) })
}

// 52 becomes "52 min" and 110 becomes "1 h 50 min"
export function formatMinutes(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return i18n.t('tracker.duration.minutes', { minutes })
  if (minutes === 0) return i18n.t('tracker.duration.hours', { hours })
  return i18n.t('tracker.duration.hoursMinutes', { hours, minutes })
}

// Whole minutes from one time to another, like a session's length
export function minutesBetween(startIso: string, endIso: string) {
  return Math.max(0, Math.round((Date.parse(endIso) - Date.parse(startIso)) / 60_000))
}

// A running clock: 2292 seconds becomes "38:12" and 3940 becomes "1:05:40"
export function formatClock(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}

// A time from the API (UTC) as a time of day in your own time zone, like "6:40 PM"
export function formatTime(isoDateTime: string) {
  return new Intl.DateTimeFormat(i18n.language, { hour: 'numeric', minute: '2-digit' }).format(new Date(isoDateTime))
}

// ----- Bouldering -----

// activity: another sport, with its own word for which (lib/activities). trained: "I trained today", with
// no details.
export const SESSION_TYPES = ['gym', 'bouldering', 'run', 'hike', 'activity', 'trained'] as const
export type SessionType = (typeof SESSION_TYPES)[number]

// A kind of session as History lists them: a type, or for "activity", which sport ("other" is all the
// activities of your own together)
export type SessionKind = Exclude<SessionType, 'activity'> | Sport

export const isSport = (kind: SessionKind): kind is Sport => (SPORTS as readonly string[]).includes(kind)

// How a place grades its problems: BUMP's dots, the V-scale or the Font scale
export const GRADE_SYSTEMS = ['bumpDots', 'v', 'font'] as const
export type GradeSystem = (typeof GRADE_SYSTEMS)[number]

// The colours a problem's holds can be. Picking one is optional when you log a problem.
export const HOLD_COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'black', 'white'] as const
export type HoldColour = (typeof HOLD_COLOURS)[number]

// One grade. For BUMP's dots, approxV and approxFont are Gear Loop's rough estimates (BUMP
// publishes no official conversion); for the other systems they're null.
export type GradeInfo = {
  grade: string
  approxV: string | null
  approxFont: string | null
}

// A grade system with its grades, easiest first, and where its estimates come from, if it has any
export type GradeSystemInfo = {
  system: GradeSystem
  grades: GradeInfo[]
  estimatesSource: string | null
  estimatesUrl: string | null
}

// A bouldering place in a list. reviewCount and averageStars cover everyone's reviews.
// lastVisitAt and myStars are yours: null when you haven't climbed there or rated it yet.
// isMine: you added the place, so you can change it.
export type PlaceListItem = {
  id: number
  slug: string
  name: string
  branch: string | null
  area: string
  gradeSystem: GradeSystem
  website: string | null
  mapUrl: string | null
  isBuiltIn: boolean
  isMine: boolean
  reviewCount: number
  averageStars: number | null
  lastVisitAt: string | null
  myStars: number | null
}

// A review as anyone can see it. authorName is the writer's display name (never their email).
export type Review = {
  id: number
  authorName: string | null
  authorAvatar?: string | null // the writer's picture's key (lib/avatars); missing from an older API
  stars: number
  text: string | null
  createdAt: string
  updatedAt: string
  isMine: boolean
}

// One place with everyone's reviews, newest first, and its other branches
export type PlaceDetail = Omit<PlaceListItem, 'lastVisitAt' | 'myStars'> & {
  reviews: Review[]
  otherBranches: { id: number; slug: string; branch: string | null; area: string }[]
}

// What you send to add a place, or to change one you added
export type SavePlace = {
  name: string
  branch: string | null
  area: string
  gradeSystem: GradeSystem
  website: string | null
  mapUrl: string | null
}

export const getGrading = () => apiFetch<GradeSystemInfo[]>('/api/grading')

export const getPlaces = () => apiFetch<PlaceListItem[]>('/api/places')

export const getPlace = (slug: string) => apiFetch<PlaceDetail>(`/api/places/${encodeURIComponent(slug)}`)

// Adding a place that's already there (same name and branch) answers 409, with its id as placeId
export const createPlace = (place: SavePlace) => apiFetch<PlaceDetail>('/api/places', { method: 'POST', body: place })

export const updatePlace = (id: number, place: SavePlace) =>
  apiFetch<PlaceDetail>(`/api/places/${id}`, { method: 'PUT', body: place })

// One review per person and place, so this adds yours or changes it
export const saveReview = (placeId: number, review: { stars: number; text: string | null }) =>
  apiFetch<Review>(`/api/places/${placeId}/review`, { method: 'PUT', body: review })

export const deleteReview = (placeId: number) => apiFetch<void>(`/api/places/${placeId}/review`, { method: 'DELETE' })

// A place that was just added or changed, in the shape of a list item. You haven't climbed
// there or rated it yet.
export function toListItem(place: PlaceDetail, mine: Pick<PlaceListItem, 'lastVisitAt' | 'myStars'> = { lastVisitAt: null, myStars: null }): PlaceListItem {
  return {
    id: place.id,
    slug: place.slug,
    name: place.name,
    branch: place.branch,
    area: place.area,
    gradeSystem: place.gradeSystem,
    website: place.website,
    mapUrl: place.mapUrl,
    isBuiltIn: place.isBuiltIn,
    isMine: place.isMine,
    reviewCount: place.reviewCount,
    averageStars: place.averageStars,
    ...mine,
  }
}

// "BUMP Bouldering · Jaya One", or just the name for a place without branches
export function placeName(place: { name: string; branch: string | null }) {
  return place.branch ? `${place.name} · ${place.branch}` : place.name
}

// A grade the way people say it: "6 dots", "1 dot" and "Alien" for BUMP; "V4" or "6A+" as they are
export function gradeLabel(t: TFunction, system: GradeSystem, grade: string) {
  if (system !== 'bumpDots') return grade
  if (grade === 'Alien') return t('tracker.bouldering.alien')
  return t('tracker.bouldering.dots', { count: Number(grade) })
}

// ----- Runs and hikes -----

// A run or a hike: the kinds with a distance, logged afterwards from a GPX file or by hand
export function isOnFoot(type: SessionType): type is 'run' | 'hike' {
  return type === 'run' || type === 'hike'
}

// Metres as kilometres with a fixed number of decimals: 5000 is "5.0", or "5.00" with 2
export function formatKm(metres: number, decimals = 1) {
  return (metres / 1000).toLocaleString(i18n.language, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

// "5.0 km", or "5.00 km" with 2 decimals
export function formatDistance(metres: number, decimals = 1) {
  return i18n.t('tracker.foot.km', { value: formatKm(metres, decimals) })
}

// "412 m"
export function formatMetres(metres: number) {
  return i18n.t('tracker.foot.metres', { value: Math.round(metres).toLocaleString(i18n.language) })
}

// How long a kilometre took on average, as a clock: 28 minutes over 5 km is "5:36". Null without a
// distance or a time.
export function formatPace(distanceM: number | null | undefined, seconds: number) {
  if (!distanceM || distanceM <= 0 || seconds <= 0) return null
  return formatClock(Math.round(seconds / (distanceM / 1000)))
}

// Whole seconds from one time to another
export function secondsBetween(startIso: string, endIso: string) {
  return Math.max(0, Math.round((Date.parse(endIso) - Date.parse(startIso)) / 1000))
}

export const FASTEST_KINDS: readonly SportRecord['kind'][] = ['fastest1k', 'fastest5k', 'fastest10k']

// The run, hike, swim and ride records a session set
export function sportRecords(session: { onFootRecords?: OnFootRecord[]; activityRecords?: ActivityRecord[] }): SportRecord[] {
  return [...(session.onFootRecords ?? []), ...(session.activityRecords ?? [])]
}

// A record's own number: "24:00" for a fastest 5K, "12.40 km" for the longest run, "412 m" for a climb,
// "1,500 m" for the longest swim
export function sportRecordValue(kind: SportRecord['kind'], value: number) {
  if (FASTEST_KINDS.includes(kind)) return formatClock(value)
  if (kind === 'biggestClimb' || kind === 'longestSwim') return formatMetres(value)
  return formatDistance(value, 2)
}

// What it beat by: "1:00 faster than your best", "+0.40 km on your longest", "+12 m on your biggest"
export function sportRecordGain(t: TFunction, { kind, value, previous }: SportRecord) {
  if (FASTEST_KINDS.includes(kind)) return t('tracker.foot.records.faster', { time: formatClock(previous - value) })
  const gain = sportRecordValue(kind, value - previous)
  return t(kind === 'biggestClimb' ? 'tracker.foot.records.higher' : 'tracker.foot.records.further', { value: gain })
}

// Every personal record on the dashboard, newest first: the gym and bouldering ones, the run and hike
// ones, and the swim and ride ones. The API sends the last two in lists of their own (so an older
// version of the site never met a kind it didn't know).
export function allRecords(dashboard: Pick<Dashboard, 'records' | 'onFootRecords' | 'activityRecords'>): PersonalRecord[] {
  const sports = [...(dashboard.onFootRecords ?? []), ...(dashboard.activityRecords ?? [])].map((record) => ({ ...record, type: 'sport' as const }))
  return [...dashboard.records, ...sports].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
}

// ----- Other sports -----

// A swim's distance, in metres like a pool: "1,000 m". Everything else longer is in kilometres.
export function sportDistance(sport: Sport | null | undefined, metres: number) {
  return sport === 'swimming' ? formatMetres(metres) : formatDistance(metres)
}

// How long 100 m took on average, the way swimmers say it: "2:15". Null without a distance or a time.
export function formatPace100(distanceM: number | null | undefined, seconds: number) {
  if (!distanceM || !(distanceM > 0) || !(seconds > 0)) return null
  return formatClock(Math.round(seconds / (distanceM / 100)))
}

// "24.6 km/h" on average. Null without a distance or a time.
export function formatSpeed(distanceM: number | null | undefined, seconds: number) {
  if (!distanceM || !(distanceM > 0) || !(seconds > 0)) return null
  const value = (distanceM / 1000 / (seconds / 3600)).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return i18n.t('tracker.activity.speed', { value })
}

// What a session of another sport comes down to: "2 of 3 won", "1,000 m", "8 rounds" or "24.6 km".
// Null when there's nothing but its length (yoga, or games and laps you didn't count).
export function activityHeadline(session: ActivityParts & { distanceM?: number | null }) {
  const games = session.details?.games
  if (games && games.length > 0) return i18n.t('tracker.activity.wonOf', { won: gamesWon(games), count: games.length })
  if (session.details?.rounds) return i18n.t('tracker.activity.roundCount', { count: session.details.rounds })
  return session.distanceM ? sportDistance(session.sport, session.distanceM) : null
}

// Its number for the right of a row in a list: that, or else how long it was
function activityNumber(session: SessionListItem) {
  const headline = activityHeadline(session)
  if (headline) return headline
  return session.endedAt ? formatMinutes(minutesBetween(session.startedAt, session.endedAt)) : ''
}

// ----- Body weight -----

export const GOAL_DIRECTIONS = ['gain', 'lose', 'keep'] as const
export type GoalDirection = (typeof GOAL_DIRECTIONS)[number]

// What you weighed on a day ("2026-12-03"). There's one weigh-in a day at most.
export type WeighIn = {
  date: string
  weightKg: number
}

// A weigh-in on the chart. averageKg is the average of your weigh-ins over the 7 days up to and
// including it: the chart's line.
export type WeightPoint = WeighIn & {
  averageKg: number
}

// Your goal. startKg and startDate are the weigh-in it started from. targetDate is optional.
export type Goal = {
  direction: GoalDirection
  targetKg: number
  startKg: number
  startDate: string
  targetDate: string | null
}

// The body-weight page: your latest weigh-in and the one before it, your goal, and your
// weigh-ins from `from` to `to`, oldest first
export type WeightOverview = {
  days: number
  from: string
  to: string
  latest: WeighIn | null
  previous: WeighIn | null
  goal: Goal | null
  entries: WeightPoint[]
}

// What you send to set your goal. The API never suggests a target; it checks that yours fits.
export type SaveGoal = {
  direction: GoalDirection
  targetKg: number
  targetDate: string | null
}

// The last 12 weeks, unless you ask for another number of days (7 to 730), such as enough to reach
// back to an older session's day
export const getWeight = (days?: number) => apiFetch<WeightOverview>(days ? `/api/weight?days=${days}` : '/api/weight')

// One weigh-in a day: saving another for the same day replaces it. Like the calls below, the
// answer is the body-weight page again, updated.
export const saveWeighIn = (date: string, weightKg: number) =>
  apiFetch<WeightOverview>(`/api/weight/${date}`, { method: 'PUT', body: { weightKg } })

export const deleteWeighIn = (date: string) => apiFetch<WeightOverview>(`/api/weight/${date}`, { method: 'DELETE' })

export const saveGoal = (goal: SaveGoal) => apiFetch<WeightOverview>('/api/weight/goal', { method: 'PUT', body: goal })

export const deleteGoal = () => apiFetch<WeightOverview>('/api/weight/goal', { method: 'DELETE' })

// The range the API takes, in kg
export const MIN_WEIGHT = 20
export const MAX_WEIGHT = 300

// A typed weight as a number, if it's 20 to 300 kg with up to 1 decimal place ("61.4" or "61,4").
// null otherwise.
export function readWeight(text: string) {
  const clean = text.trim().replace(',', '.')
  if (!/^\d{1,3}(\.\d)?$/.test(clean)) return null
  const kg = Number(clean)
  return kg >= MIN_WEIGHT && kg <= MAX_WEIGHT ? kg : null
}

// Body weight always shows one decimal, like a scale: 61.4 stays "61.4" and 65 becomes "65.0"
export function formatWeight(kg: number) {
  return kg.toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

// A change in weight with its sign: "+0.3", "−1.2" (with a real minus sign), or "0.0"
export function formatWeightChange(kg: number) {
  const rounded = Math.round(kg * 10) / 10
  if (rounded === 0) return formatWeight(0)
  return `${rounded > 0 ? '+' : '−'}${formatWeight(Math.abs(rounded))}`
}

// How far your latest weigh-in has come towards your goal. share: the part of the way from the
// start to the target (0 to 1), for gain and lose. toGo: what's left in kg, 0 once it's reached.
// offBy: for keep, how far you are from the weight to keep, above (+) or below (−).
export function goalProgress(goal: Goal, latestKg: number) {
  const span = goal.targetKg - goal.startKg
  const share = span === 0 ? 1 : Math.min(1, Math.max(0, (latestKg - goal.startKg) / span))
  const left = goal.direction === 'lose' ? latestKg - goal.targetKg : goal.targetKg - latestKg
  return {
    share,
    toGo: Math.max(0, Math.round(left * 10) / 10),
    offBy: Math.round((latestKg - goal.targetKg) * 10) / 10,
  }
}

// ----- Dashboard -----

// A grade and its grade system, such as 7 in BUMP dots
export type GradeValue = {
  system: GradeSystem
  grade: string
}

// This week so far, Monday to Sunday (Malaysian days). week is its number in the year.
// sessionsByDay has seven numbers, Monday first. liftedKg and lastWeekLiftedKg add up the gym
// volume like a session's volumeKg; last week's is the whole week. runM, hikeM and climbM add up this
// week's runs, hikes and climb in metres (missing from an API from before runs and hikes).
export type WeekSummary = {
  week: number
  from: string
  to: string
  sessions: number
  target: number
  sessionsByDay: number[]
  liftedKg: number
  lastWeekLiftedKg: number
  sends: number
  hardestSend: GradeValue | null
  runM?: number
  hikeM?: number
  climbM?: number
}

// The weeks in a row that reached your weekly target. includesThisWeek: this week has reached it
// already; until it does, it doesn't break the streak either.
export type StreakSummary = {
  weeks: number
  includesThisWeek: boolean
  best: number
}

// A day with sessions on the activity grid. minutes adds up the sessions that have a length;
// untimed counts the ones added without one.
export type ActivityDay = {
  date: string
  sessions: number
  minutes: number
  untimed: number
}

// Sends per grade over the last 90 days, in the grade system you sent the most in. grades runs
// from the grade above your hardest send down to your easiest, like the pyramid reads.
export type GradePyramid = {
  system: GradeSystem
  days: number
  grades: { grade: string; sends: number }[]
  hardestSend: GradeInfo
  hardestFlash: string | null
}

// A personal record: a gym set that beat your best of an exercise, or the first time you sent
// a grade. type says which, so TypeScript knows which fields are there.
export type PersonalRecord = { sessionId: number; startedAt: string } & (
  | {
      type: 'gym'
      exerciseId: number
      name: string
      weightKg: number
      reps: number
      previousWeightKg: number
      previousReps: number
    }
  | {
      type: 'bouldering'
      gradeSystem: GradeSystem
      grade: string
      previousBest: string
    }
  | ({ type: 'sport' } & SportRecord)
)

// ----- Pip's Training Island (Part 134 in the API) -----
//
// The API decides how big each place is and which hidden places are found; the site only shows it.
// unseen: what opened or grew since you last looked.
export type IslandPlace = 'gym' | 'peaks' | 'bay' | 'circuit' | 'home'
export type IslandSize = 'starter' | 'medium' | 'full'
export type HiddenPlace = 'forestTrail' | 'muayThaiCorner' | 'yogaGarden' | 'cyclingPath' | 'badmintonCourt' | 'waterfall' | 'campsite' | 'lookout'
export type IslandUnlock = HiddenPlace | `${IslandPlace}${'Medium' | 'Full'}`
export type Island = {
  weeksTrained: number
  places: { place: IslandPlace; sessions: number; size: IslandSize; nextAt: number | null }[] // nextAt: the number of sessions it grows at, null once it's full
  found: HiddenPlace[]
  toFind: number
  unseen: IslandUnlock[]
}

// Everything the dashboard shows, from GET /api/dashboard. Days are Malaysian days.
export type Dashboard = {
  today: string
  thisWeek: WeekSummary
  streak: StreakSummary
  bodyWeight: { latest: WeighIn | null; goal: Goal | null }
  activity: { from: string; to: string; sessions: number; days: ActivityDay[] }
  pyramid: GradePyramid | null
  records: PersonalRecord[]
  // Your latest run and hike records, newest first (see allRecords). Missing from an older API.
  onFootRecords?: ({ sessionId: number; startedAt: string } & OnFootRecord)[]
  // The same for swims and rides
  activityRecords?: ({ sessionId: number; startedAt: string } & ActivityRecord)[]
  recentSessions: SessionListItem[]
  // Whether Home shows the welcome card (no sessions yet, and not closed), and whether the first-time
  // setup was saved. An API from before them leaves both out, which reads as no card.
  showWelcome?: boolean
  setUp?: boolean
  // The date of the newest "What's new" you've seen (lib/whatsNew): null for none yet, missing from an
  // older API
  whatsNewSeenOn?: string | null
  // Missing from an API before Part 134, which reads as a starter island without numbers
  island?: Island
}

export const getDashboard = () => apiFetch<Dashboard>('/api/dashboard')

// What Pip has shown you on the island, so it's only new once, on every device
export const markIslandSeen = (unlocks: IslandUnlock[]) => apiFetch<void>('/api/dashboard/island/seen', { method: 'POST', body: { unlocks } })

// Closes the welcome card for good, on every device
export const dismissWelcome = () => apiFetch<void>('/api/dashboard/welcome/dismiss', { method: 'POST' })
