import type { TFunction } from 'i18next'
import { formatDistance, formatVolume, gradeLabel, type IslandPlace, type WeekSummary } from '../tracker'

// What you did at a place this week, for its card: "This week: 4.7 t lifted, up 8%" at the gym, boulders sent
// and kilometres hiked at the peaks, kilometres run at the track. Empty when there's nothing to tell.
export function placeWeek(t: TFunction, place: IslandPlace, week: WeekSummary) {
  const parts: string[] = []
  if (place === 'gym' && week.liftedKg > 0) {
    const volume = formatVolume(week.liftedKg)
    const percent = week.lastWeekLiftedKg > 0 ? Math.round((week.liftedKg / week.lastWeekLiftedKg - 1) * 100) : 0
    parts.push(percent > 0 ? t('tracker.island.week.liftedMore', { volume, percent }) : t('tracker.island.week.lifted', { volume }))
  }
  if (place === 'peaks') {
    if (week.sends > 0) parts.push(t('tracker.bouldering.sendCount', { count: week.sends }))
    if (week.hardestSend) parts.push(t('tracker.dashboard.hardest', { grade: gradeLabel(t, week.hardestSend.system, week.hardestSend.grade) }))
    if (week.hikeM) parts.push(t('tracker.island.week.hiked', { distance: formatDistance(week.hikeM) }))
  }
  if (place === 'circuit' && week.runM) parts.push(t('tracker.island.week.ran', { distance: formatDistance(week.runM) }))
  return parts.length > 0 ? t('tracker.island.week.line', { list: parts.join(t('tracker.activity.listComma')) }) : ''
}
