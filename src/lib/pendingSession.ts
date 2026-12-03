import i18n from '../i18n'
import {
  formatKg,
  isRecord,
  setVolume,
  type BestSet,
  type DraftExercise,
  type Equipment,
  type Exercise,
  type Muscle,
  type SaveSession,
  type SessionDraft,
  type SetValues,
  type Visibility,
} from './tracker'

// The session you're logging, kept on this device (in localStorage) until the server has
// saved it. Closing the page, losing signal or the server being asleep can't lose it.
// There's one at a time: save or discard it before starting another.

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

// For a session added afterwards: the day, start time and length, as typed
export type PastTimes = {
  date: string // like "2026-12-03"
  time: string // like "07:30"
  minutes: string // empty when you don't remember
}

export type PendingSession = {
  mode: 'live' | 'past'
  clientId: string // the id that stops the server saving the session twice
  workoutId: number | null
  title: string
  startedAt: string | null // UTC; null while a past session doesn't have its time yet
  endedAt: string | null // live: when you tapped Finish; past: start + length, if you gave one
  past: PastTimes | null // only for sessions added afterwards
  visibility: Visibility
  restSeconds: number | null // null when the rest timer is off
  restEndsAt: number | null // live: when the current rest ends, in milliseconds
  note: string
  exercises: PendingExercise[]
  openIndex: number // the exercise that's open on screen
  reviewing: boolean // on the wrap-up screen, not saved yet
}

export function loadPending(): PendingSession | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const session = JSON.parse(saved) as PendingSession
    // Something that doesn't look like a session is ignored rather than breaking the page
    return typeof session.clientId === 'string' && Array.isArray(session.exercises) ? session : null
  } catch {
    return null // storage switched off, or something unreadable in it
  }
}

export function savePending(session: PendingSession) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Storage switched off or full: the session still works while the page stays open
  }
}

export function clearPending() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear
  }
}

// Where a session in progress carries on
export function resumePath(session: PendingSession) {
  if (session.reviewing) return '/dashboard/log/finish'
  return session.mode === 'live' ? '/dashboard/log/live' : '/dashboard/log/past'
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

// A live session, starting now. crypto.randomUUID() makes the clientId.
export function startLive(draft: SessionDraft): PendingSession {
  return {
    mode: 'live',
    clientId: crypto.randomUUID(),
    workoutId: draft.workoutId,
    title: draft.title,
    startedAt: new Date().toISOString(),
    endedAt: null,
    past: null,
    visibility: draft.visibility,
    restSeconds: draft.restSeconds,
    restEndsAt: null,
    note: '',
    exercises: draft.exercises.map(fromDraft),
    openIndex: 0,
    reviewing: false,
  }
}

// A day in your own time zone, like "2026-12-03"
function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// Today, and the day a number of days back (1 is yesterday), in your own time zone
export function today() {
  return localDate(new Date())
}

export function daysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days) // goes back across months and years on its own
  return localDate(date)
}

// The last few days for the day buttons, newest first: each one's date, short weekday
// ("Wed") and day of the month (2)
export function recentDays(count: number) {
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' })
  return Array.from({ length: count }, (_, back) => {
    const date = new Date()
    date.setDate(date.getDate() - back)
    return { date: localDate(date), weekday: weekday.format(date), day: date.getDate() }
  })
}

// A session you're adding afterwards. It asks when it was first, then fills in the sets.
export function startPast(workout: { id: number; name: string }): PendingSession {
  return {
    mode: 'past',
    clientId: crypto.randomUUID(),
    workoutId: workout.id,
    title: workout.name,
    startedAt: null,
    endedAt: null,
    past: { date: today(), time: '', minutes: '' },
    visibility: 'summary', // replaced by your default when the sets are filled in
    restSeconds: null,
    restEndsAt: null,
    note: '',
    exercises: [],
    openIndex: 0,
    reviewing: false,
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

const isValidSet = (set: PendingSet) => isValidWeight(set.weight) && isValidReps(set.reps)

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
  const problems: string[] = []
  if (session.startedAt === null) {
    problems.push(i18n.t('tracker.log.problems.noTime'))
  } else if (Date.parse(session.startedAt) > now + 5 * 60_000) {
    problems.push(i18n.t('tracker.log.problems.future'))
  }

  const counted = session.exercises.flatMap((exercise) => exercise.sets.filter((set) => counts(session.mode, set)))
  if (counted.length === 0) {
    problems.push(i18n.t(session.mode === 'live' ? 'tracker.log.problems.tickOne' : 'tracker.log.problems.fillOne'))
  } else if (!counted.every(isValidSet)) {
    problems.push(i18n.t('tracker.log.problems.badSet'))
  }
  return problems
}

// The session as the API wants it: only the sets that count, as numbers, and only
// exercises that still have one
export function toSaveRequest(session: PendingSession): SaveSession {
  return {
    clientId: session.clientId,
    workoutId: session.workoutId,
    title: session.title,
    startedAt: session.startedAt ?? '',
    endedAt: session.endedAt,
    visibility: session.visibility,
    note: session.note.trim() || null,
    exercises: session.exercises
      .map((exercise) => ({
        exerciseId: exercise.exerciseId,
        note: exercise.note.trim() || null,
        sets: exercise.sets
          .filter((set) => counts(session.mode, set))
          .map((set) => ({ weightKg: toNumber(set.weight) || 0, reps: toNumber(set.reps), done: true })),
      }))
      .filter((exercise) => exercise.sets.length > 0),
  }
}
