import i18n from '../i18n'
import {
  formatKg,
  isOnFoot,
  isRecord,
  localDay,
  minutesBetween,
  setVolume,
  type BestSet,
  type DraftExercise,
  type EditSession,
  type Equipment,
  type Exercise,
  type GradeInfo,
  type GradeSystem,
  type GradeSystemInfo,
  type HoldColour,
  type Muscle,
  type PlaceListItem,
  type RoutePoint,
  type SaveSession,
  type SessionDetail,
  type SessionDraft,
  type SessionType,
  type SetValues,
  type Visibility,
} from './tracker'
import type { ActivityParts, OwnActivity, Sport } from './activities'
import { newId } from './newId'
import { activityTitle, emptyActivity, readActivity, type PendingActivity } from './pendingActivity'
import { dayPart, readDecimal, readTimes } from './typedTimes'

// The session you're logging, kept on this device (in localStorage) until the server has
// saved it. Closing the page, losing signal or the server being asleep can't lose it.
// There's one at a time, of any kind: save or discard it before starting another.

const STORAGE_KEY = 'cy-tracker-session'

// The API takes up to 30 exercises in a session and 30 sets in an exercise
export const MAX_EXERCISES = 30
export const MAX_SETS = 30

// A set as you typed it. Weight and reps stay text while you type, so "57." isn't cut short.
export type PendingSet = {
  weight: string
  reps: string
  done: boolean
}

export type PendingExercise = {
  exerciseId: number
  name: string
  muscle: Muscle | null
  equipment: Equipment
  weightStep: number // what the + kg button adds
  // false for an exercise added from the picker during the session: its best and last
  // time weren't loaded, so the screen can't spot a record (the server still does on save)
  hasHistory: boolean
  best: BestSet | null // your best before this session
  lastTime: SetValues[]
  lastDoneAt: string | null
  note: string
  sets: PendingSet[]
}

// Where a bouldering session is, as it was when the session started. myStars is your rating
// of the place then, so the end of the session can offer to rate it.
export type PendingPlace = {
  id: number
  slug: string
  name: string
  branch: string | null
  area: string
  gradeSystem: GradeSystem
  myStars: number | null
}

// A boulder problem you logged: its grade in the session's grade system, how many goes it
// took and whether you sent it. A send on the first go is a flash.
export type PendingClimb = {
  id: string // only for the screen, to tell problems apart when you change or remove one
  grade: string
  attempts: number
  sent: boolean
  holdColour: HoldColour | null
  note: string
  // When you logged it during a live session, for the time beside it in the list. Only kept on
  // this device (the API doesn't take it), and left out for sessions added afterwards.
  loggedAt?: string
}

// For a session added afterwards: the day, start time and length, as typed
export type PastTimes = {
  date: string // like "2026-12-03"
  time: string // like "07:30"
  minutes: string // empty when you don't remember
}

// A run or hike as you typed it, or as a GPX file filled it in. Everything stays text while you type,
// like a set's weight, and is checked by readFoot. From a file, `route` holds every point and
// `fileTimes` its exact start and end, and the totals come from the route (`fromRoute`): the API works
// them out again from the points. A saved session with a route keeps its totals the same way.
export type PendingFoot = {
  how: 'hand' | 'file'
  date: string // like "2026-12-06"
  time: string // like "07:12"
  hours: string
  minutes: string
  distance: string // in km, like "5" or "6.21"
  climb: string // in metres; empty when you don't know it
  fromRoute: boolean
  route: RoutePoint[] | null
  fileName: string | null
  fileTimes: { startedAt: string; endedAt: string } | null
}

export type PendingSession = {
  mode: 'live' | 'past'
  type: SessionType
  clientId: string // the id that stops the server saving the session twice
  workoutId: number | null
  title: string
  startedAt: string | null // UTC; null while a past session doesn't have its time yet
  endedAt: string | null // live: when you tapped Finish; past: start + length, if you gave one
  past: PastTimes | null // only for sessions added afterwards
  visibility: Visibility
  restSeconds: number | null // null when the rest timer is off
  restEndsAt: number | null // live: when the current rest ends, in milliseconds
  // live: how long the current rest is in all, in seconds, for the bar that fills as it runs down.
  // +15s makes it longer; null when you're not resting.
  restLength: number | null
  note: string
  exercises: PendingExercise[]
  openIndex: number // the exercise that's open on screen
  reviewing: boolean // on the wrap-up screen, not saved yet
  // Bouldering only (null or empty for the gym): the place, the grade system the problems are
  // graded in, every system's grades (kept here, so logging works without the server) and
  // the problems, in the order you logged them
  place: PendingPlace | null
  gradeSystem: GradeSystem | null
  grading: GradeSystemInfo[]
  climbs: PendingClimb[]
  // A run or hike's details (null for the gym and bouldering)
  foot: PendingFoot | null
  // Another sport's details (null for every other kind)
  activity: PendingActivity | null
}

export function loadPending(): PendingSession | null {
  return parsePending(pendingSnapshot())
}

// The session as it's stored: text, which stays the same string until the session changes. That's
// what useSyncExternalStore compares to know whether to draw again (see usePendingSession).
export function pendingSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null // storage switched off
  }
}

// The stored text as a session, or null when there's none or it doesn't look like one
export function parsePending(saved: string | null): PendingSession | null {
  if (!saved) return null
  try {
    const session = JSON.parse(saved) as Partial<PendingSession>
    // Something that doesn't look like a session is ignored rather than breaking the page
    if (typeof session.clientId !== 'string' || !Array.isArray(session.exercises)) return null
    // A gym session kept from before bouldering existed has none of the bouldering fields, one
    // from before Part 33 has no restLength (the rest bar then goes by your rest timer setting), and one
    // from before runs and hikes has no foot, nor one from before the other sports an activity
    return {
      type: 'gym',
      place: null,
      gradeSystem: null,
      grading: [],
      climbs: [],
      restLength: null,
      foot: null,
      activity: null,
      ...session,
    } as PendingSession
  } catch {
    return null // something unreadable in storage
  }
}

// Tells the rest of this tab that the session changed, so the tab bar and the resume bar keep up.
// Other tabs hear about it from the browser's own storage event.
const CHANGE_EVENT = 'cy-tracker-session-change'

function announceChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT))
}

// For useSyncExternalStore: calls back whenever the session changes, in this tab or another one.
// It returns the function that stops listening, like an effect's cleanup.
export function subscribePending(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) callback()
  }
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener('storage', onStorage)
  }
}

// Whether it was kept: false when storage is switched off or full (a very long route can fill it)
export function savePending(session: PendingSession) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    announceChange()
    return true
  } catch {
    // Storage switched off or full: the session still works while the page stays open
    return false
  }
}

export function clearPending() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    announceChange()
  } catch {
    // Nothing to clear
  }
}

// The page where a session is logged
export function sessionPath(session: PendingSession) {
  if (session.foot) return '/dashboard/log/foot'
  if (session.activity) return '/dashboard/log/activity'
  if (session.type === 'bouldering') return '/dashboard/log/bouldering'
  return session.mode === 'live' ? '/dashboard/log/live' : '/dashboard/log/past'
}

// Where a session in progress carries on: the wrap-up screen once you've finished logging it
export function resumePath(session: PendingSession) {
  return session.reviewing ? '/dashboard/log/finish' : sessionPath(session)
}

// What to call it where you carry on with it. The title can be empty for now: you cleared it, or it's a
// new activity of your own you haven't named yet.
export function pendingTitle({ title, activity }: PendingSession) {
  if (title.trim() || !activity) return title
  return activityTitle(activity) || i18n.t('tracker.activity.yours.other')
}

const emptySet = (): PendingSet => ({ weight: '', reps: '', done: false })

// Starts from last time's sets, or from three empty ones the first time
function fromDraft(exercise: DraftExercise): PendingExercise {
  return {
    exerciseId: exercise.exerciseId,
    name: exercise.name,
    muscle: exercise.muscle,
    equipment: exercise.equipment,
    weightStep: exercise.weightStep,
    hasHistory: true,
    best: exercise.best,
    lastTime: exercise.lastTime,
    lastDoneAt: exercise.lastDoneAt,
    note: '',
    sets:
      exercise.lastTime.length > 0
        ? exercise.lastTime.map((set) => ({ weight: String(set.weightKg), reps: String(set.reps), done: false }))
        : [emptySet(), emptySet(), emptySet()],
  }
}

// An exercise added from the picker during the session, starting with three empty sets
export function fromExercise(exercise: Exercise): PendingExercise {
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    muscle: exercise.muscle,
    equipment: exercise.equipment,
    weightStep: exercise.weightStep,
    hasHistory: false,
    best: null,
    lastTime: [],
    lastDoneAt: null,
    note: '',
    sets: [emptySet(), emptySet(), emptySet()],
  }
}

// The fields a gym session leaves empty
const noBouldering = { place: null, gradeSystem: null, grading: [], climbs: [], foot: null, activity: null } satisfies Partial<PendingSession>

// A live session, starting now. newId() makes the clientId.
export function startLive(draft: SessionDraft): PendingSession {
  return {
    mode: 'live',
    type: 'gym',
    clientId: newId(),
    workoutId: draft.workoutId,
    title: draft.title,
    startedAt: new Date().toISOString(),
    endedAt: null,
    past: null,
    visibility: draft.visibility,
    restSeconds: draft.restSeconds,
    restEndsAt: null,
    restLength: null,
    note: '',
    exercises: draft.exercises.map(fromDraft),
    openIndex: 0,
    reviewing: false,
    ...noBouldering,
  }
}

// Today, and the day a number of days back (1 is yesterday), in your own time zone
export function today() {
  return localDay(new Date())
}

export function daysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days) // goes back across months and years on its own
  return localDay(date)
}

// The last few days for the day buttons, newest first: each one's date, short weekday
// ("Wed") and day of the month (2)
export function recentDays(count: number) {
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' })
  return Array.from({ length: count }, (_, back) => {
    const date = new Date()
    date.setDate(date.getDate() - back)
    return { date: localDay(date), weekday: weekday.format(date), day: date.getDate() }
  })
}

// A session you're adding afterwards. It asks when it was first, then fills in the sets. The form starts
// on `day`, here and in the ones below: today, unless you're adding details to a day you marked as trained.
export function startPast(workout: { id: number; name: string }, day = today()): PendingSession {
  return {
    mode: 'past',
    type: 'gym',
    clientId: newId(),
    workoutId: workout.id,
    title: workout.name,
    startedAt: null,
    endedAt: null,
    past: { date: day, time: '', minutes: '' },
    visibility: 'private', // replaced by your default when the sets are filled in
    restSeconds: null,
    restEndsAt: null,
    restLength: null,
    note: '',
    exercises: [],
    openIndex: 0,
    reviewing: false,
    ...noBouldering,
  }
}

// A bouldering session at a place, live (starting now) or added afterwards (it asks when it was
// first). Its problems are graded in the place's own system.
export function boulderingSession(
  mode: PendingSession['mode'],
  place: PlaceListItem,
  grading: GradeSystemInfo[],
  visibility: Visibility,
  day = today(),
): PendingSession {
  return {
    mode,
    type: 'bouldering',
    clientId: newId(),
    workoutId: null,
    title: i18n.t('tracker.bouldering.title'),
    startedAt: mode === 'live' ? new Date().toISOString() : null,
    endedAt: null,
    past: mode === 'past' ? { date: day, time: '', minutes: '' } : null,
    visibility,
    restSeconds: null,
    restEndsAt: null,
    restLength: null,
    note: '',
    exercises: [],
    openIndex: 0,
    reviewing: false,
    place: toPendingPlace(place),
    gradeSystem: place.gradeSystem,
    grading,
    climbs: [],
    foot: null,
    activity: null,
  }
}

// ----- Runs and hikes -----

// The API's limits for a run or hike
const MAX_DISTANCE_KM = 200
const MAX_CLIMB_M = 10_000
const MAX_KMH = 30

// "Morning run", "Evening hike": a title from the time of day it started, until you type your own
export function footTitle(type: 'run' | 'hike', time: string) {
  return i18n.t(`tracker.foot.titles.${dayPart(time)}`, { context: type })
}

// A run or a hike (you can switch between them on the form) added afterwards, from a GPX file or by hand. The tracker
// doesn't record GPS, so a run or hike is always added afterwards.
export function footSession(how: PendingFoot['how'], visibility: Visibility, day = today(), type: 'run' | 'hike' = 'run'): PendingSession {
  return {
    mode: 'past',
    type,
    clientId: newId(),
    workoutId: null,
    title: footTitle(type, ''),
    startedAt: null,
    endedAt: null,
    past: null,
    visibility,
    restSeconds: null,
    restEndsAt: null,
    restLength: null,
    note: '',
    exercises: [],
    openIndex: 0,
    reviewing: false,
    place: null,
    gradeSystem: null,
    grading: [],
    climbs: [],
    foot: {
      how,
      date: day,
      time: '',
      hours: '',
      minutes: '',
      distance: '',
      climb: '',
      fromRoute: false,
      route: null,
      fileName: null,
      fileTimes: null,
    },
    activity: null,
  }
}

export type FootTimes = { startedAt: string; endedAt: string; distanceM: number; elevationGainM: number | null }

// A run or hike's start, end, distance and climb, or what's wrong with them, with the API's limits:
// up to 24 hours, 10 m to 200 km, up to 10,000 m of climb, and under 30 km/h (faster is a typo).
export function readFoot(foot: PendingFoot, now: number): { ok: true; value: FootTimes } | { ok: false; problems: string[] } {
  const t = (key: 'tooLong' | 'noDistance' | 'distance' | 'tooFast' | 'climb') =>
    i18n.t(`tracker.foot.problems.${key}` as const)

  const { start, seconds, problems } = readTimes(foot, now, t('tooLong'))

  const km = readDecimal(foot.distance)
  if (foot.distance.trim() === '') problems.push(t('noDistance'))
  else if (Number.isNaN(km) || km < 0.01 || km > MAX_DISTANCE_KM) problems.push(t('distance'))
  else if (seconds !== null && seconds > 0 && km / (seconds / 3600) >= MAX_KMH) problems.push(t('tooFast'))

  const climbText = foot.climb.trim()
  const climb = climbText === '' ? null : Number(climbText)
  if (climbText !== '' && (!/^\d{1,5}$/.test(climbText) || (climb ?? 0) > MAX_CLIMB_M)) problems.push(t('climb'))

  if (problems.length > 0 || start === null || seconds === null) return { ok: false, problems }
  return {
    ok: true,
    value: {
      startedAt: new Date(start).toISOString(),
      endedAt: new Date(start + seconds * 1000).toISOString(),
      distanceM: Math.round(km * 1000),
      elevationGainM: climb,
    },
  }
}

// A run or hike with its details changed: the start and end follow while they make sense, as for a
// session added afterwards; the wrap-up checks them again
export function withFoot(session: PendingSession, foot: PendingFoot, now: number): PendingSession {
  const result = readFoot(foot, now)
  return result.ok ? { ...session, foot, startedAt: result.value.startedAt, endedAt: result.value.endedAt } : { ...session, foot }
}

// ----- Other sports -----

// A session of another sport, always added afterwards, like a run: one of the five on the list, one of
// your own activities, or a new one of your own
export function activitySession(sport: Sport, own: OwnActivity | null, visibility: Visibility, day = today()): PendingSession {
  const activity = { ...emptyActivity(sport, own), date: day }
  return {
    mode: 'past',
    type: 'activity',
    clientId: newId(),
    workoutId: null,
    title: activityTitle(activity),
    startedAt: null,
    endedAt: null,
    past: null,
    visibility,
    restSeconds: null,
    restEndsAt: null,
    restLength: null,
    note: '',
    exercises: [],
    openIndex: 0,
    reviewing: false,
    ...noBouldering,
    activity,
  }
}

// The session with its activity changed: the start and end follow while they make sense, as for a run,
// and so does a title it gave itself (one you typed stays)
export function withActivity(session: PendingSession, activity: PendingActivity, now: number): PendingSession {
  const auto = session.activity !== null && session.title === activityTitle(session.activity)
  const title = auto ? activityTitle(activity) : session.title
  const result = readActivity(activity, now)
  return result.ok
    ? { ...session, title, activity, startedAt: result.value.startedAt, endedAt: result.value.endedAt }
    : { ...session, title, activity }
}

export function toPendingPlace(place: PlaceListItem): PendingPlace {
  return {
    id: place.id,
    slug: place.slug,
    name: place.name,
    branch: place.branch,
    area: place.area,
    gradeSystem: place.gradeSystem,
    myStars: place.myStars,
  }
}

// The grades of the session's grade system, easiest first
export function gradesOf(session: PendingSession): GradeInfo[] {
  return session.grading.find((info) => info.system === session.gradeSystem)?.grades ?? []
}

// A bouldering session's totals so far: problems, sends, flashes, and the hardest grade sent
// (the first one logged, if two tie), or null before the first send
export function boulderTotals(session: PendingSession) {
  const order = gradesOf(session).map((info) => info.grade)
  let hardest: string | null = null
  for (const climb of session.climbs) {
    if (climb.sent && (hardest === null || order.indexOf(climb.grade) > order.indexOf(hardest))) {
      hardest = climb.grade
    }
  }
  return {
    problems: session.climbs.length,
    sends: session.climbs.filter((climb) => climb.sent).length,
    flashes: session.climbs.filter((climb) => climb.sent && climb.attempts === 1).length,
    hardest,
  }
}

// Fills in a past session's exercises from the sessions before its start time
export function fillFromDraft(session: PendingSession, draft: SessionDraft): PendingSession {
  return { ...session, visibility: draft.visibility, exercises: draft.exercises.map(fromDraft), openIndex: 0 }
}

// Turns the typed day, start time and length into UTC times, or says what's wrong.
// A date and time without a time zone are read as your own time zone.
export function readPastTimes(
  past: PastTimes,
  now: number,
): { ok: true; startedAt: string; endedAt: string | null } | { ok: false; problem: string } {
  const start = new Date(`${past.date}T${past.time}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(past.date) || !/^\d{2}:\d{2}(:\d{2})?$/.test(past.time) || Number.isNaN(start.getTime())) {
    return { ok: false, problem: i18n.t('tracker.log.problems.noTime') }
  }
  if (start.getFullYear() < 2020) {
    return { ok: false, problem: i18n.t('tracker.log.problems.tooEarly') }
  }
  // A few minutes of slack, like the API, in case the phone's clock runs a little fast
  if (start.getTime() > now + 5 * 60_000) {
    return { ok: false, problem: i18n.t('tracker.log.problems.future') }
  }

  const minutesText = past.minutes.trim()
  if (minutesText === '') {
    return { ok: true, startedAt: start.toISOString(), endedAt: null }
  }
  const minutes = Number(minutesText)
  if (!/^\d{1,3}$/.test(minutesText) || minutes < 1 || minutes > 720) {
    return { ok: false, problem: i18n.t('tracker.log.problems.minutes') }
  }
  const end = start.getTime() + minutes * 60_000
  if (end > now + 5 * 60_000) {
    return { ok: false, problem: i18n.t('tracker.log.problems.endsLater') }
  }
  return { ok: true, startedAt: start.toISOString(), endedAt: new Date(end).toISOString() }
}

// A session added afterwards with its times changed in the When card. The times are kept as you typed
// them; the start and end only move while they make sense, and the wrap-up checks them again.
export function withPastTimes(session: PendingSession, times: PastTimes, now: number): PendingSession {
  const result = readPastTimes(times, now)
  return result.ok ? { ...session, past: times, startedAt: result.startedAt, endedAt: result.endedAt } : { ...session, past: times }
}

// "57,5" and "57.5" both become 57.5. Empty becomes 0, which is how bodyweight sets are saved.
export function toNumber(text: string) {
  return Number(text.trim().replace(',', '.'))
}

const isBlank = (set: PendingSet) => set.weight.trim() === '' && set.reps.trim() === ''

// Whether a set counts: in a live session the ones you ticked off, in a past session
// every set you filled in. Only these are saved.
export function counts(mode: PendingSession['mode'], set: PendingSet) {
  return mode === 'live' ? set.done : !isBlank(set)
}

// The same limits the API checks. A weight is up to 1000 kg with up to 2 decimals after a
// dot or a comma, or empty for bodyweight. Reps are a whole number from 1 to 500.
export function isValidWeight(text: string) {
  const weight = text.trim()
  return weight === '' || (/^\d{1,4}([.,]\d{1,2})?$/.test(weight) && toNumber(weight) <= 1000)
}

export function isValidReps(text: string) {
  const reps = text.trim()
  return /^\d{1,3}$/.test(reps) && Number(reps) >= 1 && Number(reps) <= 500
}

export const isValidSet = (set: PendingSet) => isValidWeight(set.weight) && isValidReps(set.reps)

// The sets that count and are filled in properly
const goodSets = (mode: PendingSession['mode'], exercise: PendingExercise) =>
  exercise.sets.filter((set) => counts(mode, set) && isValidSet(set))

// The position of the set that beats your best from before, or -1. Like the API, it's the
// session's best set (heaviest, then most reps, the earlier one if two tie), and only if it
// beats the earlier best. The first time you do an exercise there's nothing to beat.
export function recordSetIndex(mode: PendingSession['mode'], exercise: PendingExercise) {
  let bestIndex = -1
  exercise.sets.forEach((set, index) => {
    if (!counts(mode, set) || !isValidSet(set)) return
    if (bestIndex === -1) {
      bestIndex = index
      return
    }
    const best = exercise.sets[bestIndex]
    const weight = toNumber(set.weight) || 0
    const bestWeight = toNumber(best.weight) || 0
    if (weight > bestWeight || (weight === bestWeight && toNumber(set.reps) > toNumber(best.reps))) {
      bestIndex = index
    }
  })
  if (bestIndex === -1) return -1
  const best = exercise.sets[bestIndex]
  return isRecord(toNumber(best.weight) || 0, toNumber(best.reps), exercise.best) ? bestIndex : -1
}

// The sets that count, in short: "57.5 kg × 5, 5, 5" when the weight stays the same,
// "60 kg × 5, 62.5 kg × 3" when it changes. Null when none count yet.
export function describeSets(mode: PendingSession['mode'], exercise: PendingExercise) {
  const sets = goodSets(mode, exercise)
  if (sets.length === 0) return null
  const weights = sets.map((set) => formatKg(toNumber(set.weight) || 0))
  const reps = sets.map((set) => set.reps.trim())
  return weights.every((weight) => weight === weights[0])
    ? `${weights[0]} kg × ${reps.join(', ')}`
    : sets.map((_, index) => `${weights[index]} kg × ${reps[index]}`).join(', ')
}

// The session's totals so far: sets that count, the weight lifted (dumbbells twice, like the
// API) and how many exercises beat your best
export function sessionTotals(session: PendingSession) {
  let sets = 0
  let volumeKg = 0
  let records = 0
  for (const exercise of session.exercises) {
    for (const set of goodSets(session.mode, exercise)) {
      sets += 1
      volumeKg += setVolume(toNumber(set.weight) || 0, toNumber(set.reps), exercise.equipment)
    }
    if (recordSetIndex(session.mode, exercise) !== -1) records += 1
  }
  return { sets, volumeKg, records }
}

// What still needs fixing before the session can be saved. Empty means it's ready.
export function findProblems(session: PendingSession, now: number): string[] {
  if (session.foot) {
    const foot = readFoot(session.foot, now)
    return foot.ok ? [] : foot.problems
  }
  if (session.activity) {
    const activity = readActivity(session.activity, now)
    return activity.ok ? [] : activity.problems
  }
  const problems: string[] = []
  if (session.startedAt === null) {
    problems.push(i18n.t('tracker.log.problems.noTime'))
  } else if (Date.parse(session.startedAt) > now + 5 * 60_000) {
    problems.push(i18n.t('tracker.log.problems.future'))
  }
  // A session added afterwards keeps its day, start time and length as you typed them, and the When
  // card changes them as you type, so they're checked again here
  if (session.mode === 'past' && session.past && session.startedAt !== null) {
    const times = readPastTimes(session.past, now)
    if (!times.ok && !problems.includes(times.problem)) problems.push(times.problem)
  }

  if (session.type === 'bouldering') {
    if (session.place === null) problems.push(i18n.t('tracker.log.problems.noPlace'))
    if (session.climbs.length === 0) problems.push(i18n.t('tracker.log.problems.logOne'))
    return problems
  }

  const counted = session.exercises.flatMap((exercise) => exercise.sets.filter((set) => counts(session.mode, set)))
  if (counted.length === 0) {
    problems.push(i18n.t(session.mode === 'live' ? 'tracker.log.problems.tickOne' : 'tracker.log.problems.fillOne'))
  } else if (!counted.every(isValidSet)) {
    problems.push(i18n.t('tracker.log.problems.badSet'))
  }
  return problems
}

// The session as the API wants it. For the gym, only the sets that count, as numbers, and only
// exercises that still have one. For bouldering, the place and every problem.
export function toSaveRequest(session: PendingSession): SaveSession {
  const bouldering = session.type === 'bouldering'
  // A run or hike: its distance and climb, and from a file every point (the API works out the totals
  // from them). The start and end come from what was typed, or from the file.
  const foot = session.foot ? readFoot(session.foot, Date.now()) : null
  const onFoot = foot?.ok ? foot.value : null
  // Another sport: its details and its distance, if it has one. A title you emptied goes back to its own.
  const activity = session.activity ? readActivity(session.activity, Date.now()) : null
  const sport = activity?.ok ? activity.value : null
  return {
    clientId: session.clientId,
    type: session.type,
    workoutId: bouldering ? null : session.workoutId,
    title: session.activity ? session.title.trim() || activityTitle(session.activity) : session.title,
    startedAt: onFoot?.startedAt ?? sport?.startedAt ?? session.startedAt ?? '',
    endedAt: onFoot?.endedAt ?? sport?.endedAt ?? session.endedAt,
    visibility: session.visibility,
    note: session.note.trim() || null,
    placeId: bouldering ? (session.place?.id ?? null) : null,
    gradeSystem: bouldering ? session.gradeSystem : null,
    climbs: !bouldering
      ? []
      : session.climbs.map((climb) => ({
          grade: climb.grade,
          attempts: climb.attempts,
          sent: climb.sent,
          holdColour: climb.holdColour,
          note: climb.note.trim() || null,
        })),
    exercises: (bouldering ? [] : session.exercises)
      .map((exercise) => ({
        exerciseId: exercise.exerciseId,
        note: exercise.note.trim() || null,
        sets: exercise.sets
          .filter((set) => counts(session.mode, set))
          .map((set) => ({ weightKg: toNumber(set.weight) || 0, reps: toNumber(set.reps), done: true })),
      }))
      .filter((exercise) => exercise.sets.length > 0),
    ...(session.foot && {
      distanceM: onFoot?.distanceM ?? null,
      elevationGainM: onFoot?.elevationGainM ?? null,
      route: session.foot.route,
    }),
    ...(session.activity && {
      sport: session.activity.sport,
      ownActivityId: session.activity.own?.id ?? null,
      effort: session.activity.effort,
      details: sport?.details ?? null,
      distanceM: sport?.distanceM ?? null,
      elevationGainM: sport?.elevationGainM ?? null,
    }),
  }
}

// ----- Changing a saved session -----

// A saved session's times the way "When was it?" shows them: the day and start time where you
// are, and the length in minutes (empty when it has none)
export function pastTimesOf(startedAt: string, endedAt: string | null): PastTimes {
  const start = new Date(startedAt)
  return {
    date: localDay(start),
    time: `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`,
    minutes: endedAt ? String(minutesBetween(startedAt, endedAt)) : '',
  }
}

// A saved session in the shape the logging screens work with, so changing it uses the same
// exercise cards, problem dialog and checks. It lives only on the edit page, never in this
// device's storage, so it can't get mixed up with a session you're logging.
// `exercises` (for each exercise's group and weight step) and `grading` (the grade lists) are
// what the edit page loads besides the session.
export function fromSaved(saved: SessionDetail, exercises: Exercise[], grading: GradeSystemInfo[]): PendingSession {
  return {
    mode: 'past',
    type: saved.type,
    clientId: saved.clientId,
    workoutId: saved.workoutId,
    title: saved.title,
    startedAt: saved.startedAt,
    endedAt: saved.endedAt,
    past: pastTimesOf(saved.startedAt, saved.endedAt),
    visibility: saved.visibility,
    restSeconds: null,
    restEndsAt: null,
    restLength: null,
    note: saved.note ?? '',
    exercises: saved.exercises.map((exercise) => {
      const known = exercises.find((item) => item.id === exercise.exerciseId)
      return {
        exerciseId: exercise.exerciseId,
        name: exercise.name,
        muscle: known?.muscle ?? null,
        equipment: exercise.equipment,
        weightStep: known?.weightStep ?? 2.5,
        // The screen can't spot records here; the server works them out again when it's saved
        hasHistory: false,
        best: null,
        lastTime: [],
        lastDoneAt: null,
        note: exercise.note ?? '',
        sets: exercise.sets.map((set) => ({ weight: String(set.weightKg), reps: String(set.reps), done: set.done })),
      }
    }),
    openIndex: -1, // every exercise starts closed, showing its sets in one line
    reviewing: false,
    place:
      saved.place && saved.gradeSystem
        ? { ...saved.place, area: '', gradeSystem: saved.gradeSystem, myStars: null }
        : null,
    gradeSystem: saved.gradeSystem,
    grading,
    climbs: saved.climbs.map((climb, index) => ({
      id: `saved-${index}`,
      grade: climb.grade,
      attempts: climb.attempts,
      sent: climb.sent,
      holdColour: climb.holdColour,
      note: climb.note ?? '',
    })),
    foot: isOnFoot(saved.type) ? footOf(saved) : null,
    activity: saved.type === 'activity' ? activityOf(saved) : null,
  }
}

// A saved run or hike's details as the form shows them. Its route stays on the server: a run with one
// keeps the distance and climb the route gave it (the API won't change them), so they can't be typed.
// fileTimes keeps its exact start and end to the second, until you change a time (see FootFields).
function footOf(saved: SessionDetail): PendingFoot {
  const times = pastTimesOf(saved.startedAt, saved.endedAt)
  const minutes = saved.endedAt ? minutesBetween(saved.startedAt, saved.endedAt) : 0
  return {
    how: 'hand',
    date: times.date,
    time: times.time,
    hours: String(Math.floor(minutes / 60)),
    minutes: String(minutes % 60),
    distance: saved.distanceM ? String(Math.round(saved.distanceM / 10) / 100) : '',
    climb: saved.elevationGainM === null || saved.elevationGainM === undefined ? '' : String(saved.elevationGainM),
    fromRoute: saved.hasRoute === true,
    route: null,
    fileName: null,
    fileTimes: saved.endedAt ? { startedAt: saved.startedAt, endedAt: saved.endedAt } : null,
  }
}

// A saved session of another sport as its form shows it, with every number back as text
function activityOf(saved: SessionDetail & ActivityParts): PendingActivity {
  const details = saved.details ?? {}
  const sport = saved.sport ?? 'other'
  const empty = emptyActivity(sport, saved.ownActivity ?? null)
  const text = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value))
  const times = pastTimesOf(saved.startedAt, saved.endedAt)
  const minutes = saved.endedAt ? minutesBetween(saved.startedAt, saved.endedAt) : 0
  return {
    ...empty,
    date: times.date,
    time: times.time,
    hours: String(Math.floor(minutes / 60)),
    minutes: String(minutes % 60),
    fileTimes: saved.endedAt ? { startedAt: saved.startedAt, endedAt: saved.endedAt } : null,
    effort: saved.effort ?? null,
    // Metres for a swim, kilometres for the others
    distance: saved.distanceM ? (sport === 'swimming' ? String(saved.distanceM) : String(saved.distanceM / 1000)) : '',
    climb: text(saved.elevationGainM),
    format: details.format ?? empty.format,
    games: details.games?.map((game) => ({ you: String(game.you), them: String(game.them) })) ?? empty.games,
    pool: details.pool ?? empty.pool,
    laps: text(details.laps),
    stroke: details.stroke ?? null,
    work: details.work ?? [],
    rounds: text(details.rounds),
    roundMinutes: details.rounds ? text(details.roundMinutes) : empty.roundMinutes,
    ride: details.ride ?? empty.ride,
    style: details.style ?? null,
    focus: details.focus ?? [],
  }
}

// The changed session the way PUT /api/sessions/{id} takes it: like saving it, without the
// clientId, the workout and the type, which can't change
export function toEditRequest(session: PendingSession): EditSession {
  const request = toSaveRequest(session)
  return {
    title: request.title.trim(),
    startedAt: request.startedAt,
    endedAt: request.endedAt,
    visibility: request.visibility,
    note: request.note,
    exercises: request.exercises,
    placeId: request.placeId,
    gradeSystem: request.gradeSystem,
    climbs: request.climbs,
    ...(session.foot && { distanceM: request.distanceM, elevationGainM: request.elevationGainM }),
    ...(session.activity && {
      ownActivityId: request.ownActivityId,
      effort: request.effort,
      details: request.details,
      distanceM: request.distanceM,
      elevationGainM: request.elevationGainM,
    }),
  }
}
