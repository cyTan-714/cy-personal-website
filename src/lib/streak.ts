import type { TFunction } from 'i18next'
import { addDays, type ActivityDay, type StreakSummary } from './tracker'

// How many sessions you did in each of the last weeks, oldest first, this week last. thisWeek is this
// week's Monday, like "2026-11-30".
export function weeklySessions(days: ActivityDay[], thisWeek: string, weeks: number) {
  const byDay = new Map(days.map((day) => [day.date, day.sessions]))
  return Array.from({ length: weeks }, (_, index) => {
    const monday = addDays(thisWeek, (index - (weeks - 1)) * 7)
    return Array.from({ length: 7 }, (_, day) => byDay.get(addDays(monday, day)) ?? 0).reduce((sum, count) => sum + count, 0)
  })
}

// How a streak counts, and your best one if it was longer than this one
export function streakRule(t: TFunction, streak: StreakSummary, target: number) {
  const rule = streak.weeks > 0 ? t('tracker.dashboard.streakRule', { count: target }) : t('tracker.dashboard.streakStart', { count: target })
  return streak.best > streak.weeks ? `${rule} ${t('tracker.dashboard.bestRun', { count: streak.best })}` : rule
}
