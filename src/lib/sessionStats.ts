import type { TFunction } from 'i18next'
import { activityStats, type ActivityStat } from './activityStats'
import {
  formatClock,
  formatDistance,
  formatMetres,
  formatMinutes,
  formatPace,
  formatVolume,
  gradeLabel,
  isOnFoot,
  minutesBetween,
  secondsBetween,
  type SessionDetail,
  type SessionListItem,
} from './tracker'

// The numbers on History's session board, for every kind of session. A session from the list has them all, so they
// show before its details are here.
export function sessionStats(t: TFunction, session: SessionListItem | SessionDetail): ActivityStat[] {
  const seconds = session.endedAt ? secondsBetween(session.startedAt, session.endedAt) : 0
  const length = session.endedAt ? formatMinutes(minutesBetween(session.startedAt, session.endedAt)) : '–'
  if (session.type === 'trained') return []
  if (session.type === 'activity') return activityStats(t, session)
  if (isOnFoot(session.type)) {
    return [
      { label: t('tracker.activity.stats.distance'), value: formatDistance(session.distanceM ?? 0, 2) },
      { label: t('tracker.foot.time'), value: seconds > 0 ? formatClock(seconds) : '–' },
      { label: t('tracker.foot.pacePerKm'), value: formatPace(session.distanceM, seconds) ?? '–' },
      { label: t('tracker.foot.climb'), value: typeof session.elevationGainM === 'number' ? formatMetres(session.elevationGainM) : '–' },
    ]
  }
  if (session.type === 'bouldering') {
    return [
      { label: t('tracker.bouldering.sends'), value: String(session.sends) },
      { label: t('tracker.bouldering.hardest'), value: session.hardestSend ? gradeLabel(t, session.gradeSystem ?? 'bumpDots', session.hardestSend) : '–' },
      { label: t('tracker.bouldering.flashes'), value: String(session.flashes) },
    ]
  }
  return [
    { label: t('tracker.log.statLifted'), value: formatVolume(session.volumeKg) },
    { label: t('tracker.log.statLength'), value: length },
    { label: t('tracker.log.statSets'), value: String(session.setsDone) },
  ]
}
