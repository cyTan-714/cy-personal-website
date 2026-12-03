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
