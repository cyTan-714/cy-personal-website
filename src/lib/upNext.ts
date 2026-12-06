import type { TFunction } from 'i18next'
import i18n from '../i18n'
import { formatDay, localDay, type GradeSystem, type PlaceListItem, type WorkoutListItem } from './tracker'

// The workout you did longest ago, so your sessions go round all of them: one you haven't done yet
// comes first, and ties go by your own order. Null when you have no workouts.
export function upNextWorkout(workouts: WorkoutListItem[]): WorkoutListItem | null {
  let pick: WorkoutListItem | null = null
  for (const workout of workouts) {
    if (pick === null) {
      pick = workout
    } else if (pick.lastDoneAt !== null) {
      // A workout earlier in your order that you haven't done yet stays the pick
      if (workout.lastDoneAt === null || Date.parse(workout.lastDoneAt) < Date.parse(pick.lastDoneAt)) pick = workout
    }
  }
  return pick
}

// The workouts as the start sheet lists them: up next first, then the rest in your order
export function startOrder(workouts: WorkoutListItem[]) {
  const next = upNextWorkout(workouts)
  return next ? [next, ...workouts.filter((workout) => workout.id !== next.id)] : []
}

// The places you've climbed at, the most recent first
export function recentPlaces(places: PlaceListItem[]) {
  return places
    .filter((place) => place.lastVisitAt !== null)
    .sort((a, b) => Date.parse(b.lastVisitAt ?? '') - Date.parse(a.lastVisitAt ?? ''))
}

// Whole days from one day to another ("2026-12-01" to "2026-12-03" is 2), counted on the calendar,
// so a clock change in between doesn't matter
function daysBetween(from: string, to: string) {
  const utc = (day: string) => {
    const [year, month, date] = day.split('-').map(Number)
    return Date.UTC(year, month - 1, date)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

// How long ago a time was, in words: "today", "yesterday", a weekday ("Wed") in the past week,
// "12 days ago", or the day itself ("Sat, Oct 3") once it's two months back
export function sinceLabel(t: TFunction, isoDateTime: string, now = new Date()) {
  const days = daysBetween(localDay(new Date(isoDateTime)), localDay(now))
  if (days <= 0) return t('tracker.start.today')
  if (days === 1) return t('tracker.start.yesterday')
  if (days < 7) return new Intl.DateTimeFormat(i18n.language, { weekday: 'short' }).format(new Date(isoDateTime))
  if (days < 60) return t('tracker.start.daysAgo', { count: days })
  return formatDay(isoDateTime)
}

// "Last done 12 days ago · 4 exercises", or "Not done yet · 5 exercises"
export function workoutLine(t: TFunction, workout: WorkoutListItem, now = new Date()) {
  const done = workout.lastDoneAt
    ? t('tracker.start.lastDone', { when: sinceLabel(t, workout.lastDoneAt, now) })
    : t('tracker.start.notDone')
  return `${done} · ${t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length })}`
}

// "Last climbed Sat · BUMP dots", or just the grade system for a place you haven't climbed at
export function placeLine(t: TFunction, place: { lastVisitAt: string | null; gradeSystem: GradeSystem }, now = new Date()) {
  const system = t(`tracker.grading.${place.gradeSystem}`)
  return place.lastVisitAt ? `${t('tracker.start.lastClimbed', { when: sinceLabel(t, place.lastVisitAt, now) })} · ${system}` : system
}
