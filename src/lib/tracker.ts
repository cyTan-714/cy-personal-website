import type { TFunction } from 'i18next'
import i18n from '../i18n'
import { apiFetch } from './api'

// The exercise tracker's API calls and the shapes of their data. Each type matches a
// record in the API's Endpoints folder; the API sends its fixed choices as lowercase words.

export const MUSCLES = ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'forearms', 'core'] as const
export type Muscle = (typeof MUSCLES)[number]

export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'other'] as const
export type Equipment = (typeof EQUIPMENT)[number]

export const VISIBILITIES = ['private', 'summary', 'public'] as const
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

// A workout in your list. lastDoneAt is when its latest session started (UTC), or null.
export type WorkoutListItem = {
  id: number
  name: string
  isStarter: boolean
  exerciseNames: string[]
  lastDoneAt: string | null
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
}

// What you send to create a workout or save one: its name and exercises in order
export type SaveWorkout = {
  name: string
  exerciseIds: number[]
}

export type TrackerSettings = {
  restTimerOn: boolean
  restSeconds: number
  defaultVisibility: Visibility
  barbellStep: number
  dumbbellStep: number
  machineStep: number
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

// A time from the API (UTC) as a short day in your own time zone, like "Sat, Nov 28"
export function formatDay(isoDateTime: string) {
  return new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(isoDateTime),
  )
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
}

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
export type SavedSession = {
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
}

// For a session added afterwards, `before` is its start time, so "last time" means the
// last session before it
export const getDraft = (workoutId: number, before?: string) =>
  apiFetch<SessionDraft>(`/api/workouts/${workoutId}/draft${before ? `?before=${encodeURIComponent(before)}` : ''}`)

// Sending the same clientId twice is safe: the API answers with the session it saved the first time
export const saveSession = (session: SaveSession) =>
  apiFetch<SavedSession>('/api/sessions', { method: 'POST', body: session })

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

export const SESSION_TYPES = ['gym', 'bouldering'] as const
export type SessionType = (typeof SESSION_TYPES)[number]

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
