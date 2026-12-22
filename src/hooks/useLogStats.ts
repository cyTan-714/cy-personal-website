import { useTranslation } from 'react-i18next'
import { exerciseName } from '../lib/builtInNames'
import type { PublicTracker } from '../lib/publicTracker'
import { formatKg, gradeLabel } from '../lib/tracker'

export type LogStat = {
  key: 'sessions' | 'streak' | 'send' | 'lift'
  label: string
  value: string
  unit?: string // small, beside the value
  note?: string // smaller still, under it
}

// The four numbers at the top of a training log: the sessions shared in the last 12 months, the
// streak, the hardest send and the best of the record lifts (bench press, when there is one).
// The words only, so members' pages (StatTiles) and the public tracker (WorldLogStats) can each
// draw them their own way.
export function useLogStats({ activity, streak, weeklyTarget, hardestSend, lifts }: PublicTracker): LogStat[] {
  const { t, i18n } = useTranslation()
  const [lift] = lifts

  return [
    {
      key: 'sessions',
      label: t('publicTracker.sessionsShared'),
      value: activity.sessions.toLocaleString(i18n.language),
      unit: t('publicTracker.inMonths'),
    },
    {
      key: 'streak',
      label: t('tracker.dashboard.streak'),
      value: String(streak.weeks),
      unit: t('publicTracker.weeks', { count: streak.weeks }),
      note: t('publicTracker.streakNote', { count: weeklyTarget }),
    },
    {
      key: 'send',
      label: t('tracker.dashboard.hardestSend'),
      value: hardestSend ? gradeLabel(t, hardestSend.system, hardestSend.grade) : '–',
      unit: hardestSend?.approxV ? t('tracker.dashboard.approx', { grade: hardestSend.approxV }) : undefined,
    },
    {
      key: 'lift',
      label: lift
        ? t('publicTracker.bestLift', { lift: exerciseName(lift.exerciseId, lift.name).toLocaleLowerCase(i18n.language) })
        : t('publicTracker.bestLiftNone'),
      value: lift ? `${formatKg(lift.weightKg)} kg` : '–',
      unit: lift ? `× ${lift.reps}` : undefined,
    },
  ]
}
