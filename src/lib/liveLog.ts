import type { TFunction } from 'i18next'
import {
  counts,
  describeSets,
  isValidSet,
  recordSetIndex,
  toNumber,
  type PendingExercise,
  type PendingSession,
  type PendingSet,
} from './pendingSession'
import { formatKg, type SetValues } from './tracker'

// The helpers behind logging a gym session one set at a time (/dashboard/log/live): stepping a
// set's numbers, which set and exercise come next, and the short lines the screen shows.

// The API's limits for a set, the same ones isValidWeight and isValidReps check
const MAX_SET_WEIGHT = 1000
const MAX_REPS = 500

// A typed number, or 0 while it's empty or not a number yet, so − and + always have somewhere to start
function numberOr0(text: string) {
  const value = toNumber(text)
  return Number.isFinite(value) ? value : 0
}

// One weight step up or down (the exercise's own step, like 2.5 kg). Rounded to 2 decimals, so
// steps of 0.1 don't drift to 57.300000000000004.
export function stepWeight(text: string, step: number, direction: 1 | -1) {
  const next = Math.round((numberOr0(text) + direction * step) * 100) / 100
  return String(Math.min(MAX_SET_WEIGHT, Math.max(0, next)))
}

export function canStepWeight(text: string, direction: 1 | -1) {
  const weight = numberOr0(text)
  return direction === 1 ? weight < MAX_SET_WEIGHT : weight > 0
}

export function stepReps(text: string, direction: 1 | -1) {
  const next = Math.round(numberOr0(text)) + direction
  return String(Math.min(MAX_REPS, Math.max(1, next)))
}

export function canStepReps(text: string, direction: 1 | -1) {
  const reps = numberOr0(text)
  return direction === 1 ? reps < MAX_REPS : reps > 1
}

// The set the −/+ box works on unless you tapped a done one: the first that isn't ticked off yet,
// or -1 when they all are
export function nextSetIndex(exercise: PendingExercise) {
  return exercise.sets.findIndex((set) => !set.done)
}

export function doneCount(exercise: PendingExercise) {
  return exercise.sets.filter((set) => set.done).length
}

// Every set ticked off (and there's at least one)
export function allSetsDone(exercise: PendingExercise) {
  return exercise.sets.length > 0 && nextSetIndex(exercise) === -1
}

// One more set, the same as the last one. When every set was done, it's the next one to do.
export function withSetAdded(exercise: PendingExercise): PendingExercise {
  const last = exercise.sets.at(-1)
  return { ...exercise, sets: [...exercise.sets, { weight: last?.weight ?? '', reps: last?.reps ?? '', done: false }] }
}

export function withoutSet(exercise: PendingExercise, index: number): PendingExercise {
  return { ...exercise, sets: exercise.sets.filter((_, position) => position !== index) }
}

// Where to go once an exercise is done: the next one in the session that still has a set to do,
// going round to the start, so one you skipped earlier comes up too. Null when every set is done.
export function nextExerciseIndex(session: PendingSession, from: number): number | null {
  const total = session.exercises.length
  for (let step = 1; step < total; step++) {
    const index = (from + step) % total
    if (nextSetIndex(session.exercises[index]) !== -1) return index
  }
  return null
}

// A set as you typed it, in short: "65 kg × 8". An empty weight is a bodyweight set, saved as 0.
export function setText(t: TFunction, set: PendingSet) {
  return t('tracker.log.setText', { weight: formatKg(toNumber(set.weight) || 0), reps: set.reps.trim() })
}

// A set still to do, for screen readers: "0 kg × " would sound broken while its reps are still blank
export function laterSetText(t: TFunction, set: PendingSet) {
  return set.reps.trim() === '' ? t('tracker.log.setNotChosen') : setText(t, set)
}

// Last time's sets in short: "65 × 8, 8, 7" when the weight stayed the same, "60 × 5, 62.5 × 3"
// when it changed, and just the reps ("12, 10, 10") for bodyweight
export function shortSets(sets: SetValues[]) {
  if (sets.length === 0) return ''
  const sameWeight = sets.every((set) => set.weightKg === sets[0].weightKg)
  if (!sameWeight) return sets.map((set) => `${formatKg(set.weightKg)} × ${set.reps}`).join(', ')
  const reps = sets.map((set) => set.reps).join(', ')
  return sets[0].weightKg === 0 ? reps : `${formatKg(sets[0].weightKg)} × ${reps}`
}

// What a set beats last time's set in the same place by: more weight, or the same weight for more
// reps. Null when it doesn't (or there was no set there last time).
export function gainOnLastTime(set: PendingSet, last: SetValues | undefined): { kg: number } | { reps: number } | null {
  if (!last || !isValidSet(set)) return null
  const weight = toNumber(set.weight) || 0
  const reps = toNumber(set.reps)
  if (weight > last.weightKg) return { kg: Math.round((weight - last.weightKg) * 100) / 100 }
  if (weight === last.weightKg && reps > last.reps) return { reps: reps - last.reps }
  return null
}

// Whether ticking this set off would make it the exercise's record, the same way the PR badge and
// the API decide it (see recordSetIndex)
export function wouldBeRecord(mode: PendingSession['mode'], exercise: PendingExercise, index: number) {
  const sets = exercise.sets.map((set, position) => (position === index ? { ...set, done: true } : set))
  return recordSetIndex(mode, { ...exercise, sets }) === index
}

// The heaviest set that counts (more reps wins a tie), or null
function topSet(mode: PendingSession['mode'], exercise: PendingExercise) {
  let top: PendingSet | null = null
  for (const set of exercise.sets) {
    if (!counts(mode, set) || !isValidSet(set)) continue
    const weight = toNumber(set.weight) || 0
    const topWeight = top === null ? -1 : toNumber(top.weight) || 0
    if (top === null || weight > topWeight || (weight === topWeight && toNumber(set.reps) > toNumber(top.reps))) top = set
  }
  return top
}

// An exercise in one line, for the list of the session's other exercises. Live: "3 sets · last
// 120 kg × 10" before you start, "2 of 3 sets · 82.5 kg × 5" (the heaviest so far) after. Added
// afterwards: "3 sets · 57.5 kg × 5, 5, 5".
export function exerciseSummary(t: TFunction, mode: PendingSession['mode'], exercise: PendingExercise) {
  const count = exercise.sets.length
  if (mode === 'live') {
    const done = doneCount(exercise)
    if (done > 0) {
      const progress = t('tracker.log.setsOf', { done, count })
      const top = topSet(mode, exercise)
      return top ? `${progress} · ${setText(t, top)}` : progress
    }
    const last = exercise.lastTime.reduce<SetValues | null>(
      (heaviest, set) => (heaviest === null || set.weightKg > heaviest.weightKg ? set : heaviest),
      null,
    )
    return last
      ? t('tracker.log.setsLast', { count, last: t('tracker.log.setText', { weight: formatKg(last.weightKg), reps: last.reps }) })
      : t('tracker.log.setCount', { count })
  }
  const sets = describeSets(mode, exercise)
  if (sets === null) return t('tracker.log.noSets')
  const filled = exercise.sets.filter((set) => counts(mode, set)).length
  return `${t('tracker.log.setCount', { count: filled })} · ${sets}`
}
