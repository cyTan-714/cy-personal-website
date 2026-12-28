import type { TFunction } from 'i18next'
import { addDays, formatDate, formatMinutes, type ActivityDay, type Dashboard } from './tracker'

// A year of training as 52 weeks from Monday to Sunday, for the dots of ActivityGrid and the flowers of
// Pip's garden (YearInBloom).

export const WEEKS = 52

// How long a day's sessions took: 0 for a rest day, 1-4 from short to long, or 'unknown' when every session
// was added without a length
export type DayLevel = number | 'unknown'

export function dayLevel(day: ActivityDay | undefined): DayLevel {
  if (!day || day.sessions === 0) return 0
  if (day.minutes === 0) return 'unknown'
  if (day.minutes < 50) return 1
  if (day.minutes < 75) return 2
  if (day.minutes < 105) return 3
  return 4
}

export function activityYear(activity: Dashboard['activity']) {
  const byDate = new Map(activity.days.map((day) => [day.date, day]))
  const weeks = Array.from({ length: WEEKS }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(activity.from, week * 7 + day)))
  // A month's name over the week its first day is in, skipped when it would crowd the one before
  const monthLabels: { week: number; label: string }[] = []
  weeks.forEach((days, week) => {
    const first = days.find((day) => day.endsWith('-01'))
    if (!first) return
    const previous = monthLabels[monthLabels.length - 1]
    if (previous && week - previous.week < 3) return
    monthLabels.push({ week, label: formatDate(first, { month: 'short' }) })
  })
  const weekdayNames = weeks[0].map((day) => formatDate(day, { weekday: 'short' }))
  return { byDate, weeks, monthLabels, weekdayNames }
}

// "Mon, Nov 30 · 52 min", "Wed, Dec 2 · 2 sessions · 1 h 50 min", "· length not recorded" or "· rest day"
export function describeDay(t: TFunction, date: string, day: ActivityDay | undefined) {
  const parts = [formatDate(date)]
  if (!day) {
    parts.push(t('tracker.dashboard.restDay'))
  } else {
    if (day.sessions > 1) parts.push(t('tracker.dashboard.sessionCount', { count: day.sessions }))
    if (day.minutes > 0) parts.push(formatMinutes(day.minutes))
    if (day.untimed > 0) {
      parts.push(day.minutes > 0 ? t('tracker.dashboard.plusUntimed', { count: day.untimed }) : t('tracker.log.noLength'))
    }
  }
  return parts.join(' · ')
}
