import type { TFunction } from 'i18next'
import { addDays, daysBetween, formatDate, type WeekSummary } from './tracker'

// This week's days, Monday to Sunday: the day's short name, what a screen reader says for it ("Mon:
// trained"), and whether you trained. today is today in Malaysia, like "2026-12-03".
export function weekDays(t: TFunction, week: WeekSummary, today: string) {
  const todayIndex = daysBetween(week.from, today)
  return week.sessionsByDay.map((count, index) => {
    const day = formatDate(addDays(week.from, index), { weekday: 'short' })
    const isToday = index === todayIndex
    const later = index > todayIndex
    const trained = count > 0
    let label = later ? day : t('tracker.dashboard.rest', { day })
    if (trained) label = t('tracker.dashboard.trained', { day })
    if (isToday) label = trained ? t('tracker.dashboard.todayTrained', { day }) : t('tracker.dashboard.today', { day })
    return { day, label, isToday, later, trained }
  })
}
