import type { TFunction } from 'i18next'
import type { Dashboard } from './tracker'

// Your week in a sentence, from the dashboard's numbers. Home says it plainly ("3 sessions this
// week. Target reached: your streak is at 7 weeks."); the screen after saving a session talks about
// the one you just added ("That's 3 sessions this week, so your streak is now 7 weeks.").
export function weekLine(t: TFunction, numbers: Pick<Dashboard, 'thisWeek' | 'streak'>, style: 'home' | 'saved') {
  const { thisWeek, streak } = numbers
  // Until this week reaches the target, this is at least 1
  const remaining = thisWeek.target - thisWeek.sessions
  const next =
    streak.weeks > 0
      ? t('tracker.dashboard.toGo', { remaining, count: streak.weeks + 1 })
      : t('tracker.dashboard.toStart', { remaining })

  if (style === 'home') {
    const sessions = t('tracker.dashboard.sessionsThisWeek', { count: thisWeek.sessions })
    if (streak.includesThisWeek) {
      return t('tracker.dashboard.join.space', { first: sessions, second: t('tracker.dashboard.targetReached', { count: streak.weeks }) })
    }
    return t('tracker.dashboard.join.space', { first: sessions, second: next })
  }

  const sessions = t('tracker.dashboard.thatsSessions', { count: thisWeek.sessions })
  // Joining sentences is a translated pattern too: Chinese has no space between them, and uses ，and 。
  if (streak.includesThisWeek) {
    return t('tracker.dashboard.join.comma', { first: sessions, second: t('tracker.dashboard.streakNow', { count: streak.weeks }) })
  }
  return t('tracker.dashboard.join.stop', { first: sessions, second: next })
}
