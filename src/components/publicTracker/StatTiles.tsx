import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import type { PublicTracker } from '../../lib/publicTracker'
import { formatKg, gradeLabel } from '../../lib/tracker'
import StatTile from './StatTile'

type Props = {
  page: PublicTracker
}

// The four numbers at the top: the sessions shared in the last 12 months, the streak, the hardest send
// and the best of the record lifts (bench press, when there is one)
export default function StatTiles({ page }: Props) {
  const { t, i18n } = useTranslation()
  const { activity, streak, weeklyTarget, hardestSend, lifts } = page
  const [lift] = lifts

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile label={t('publicTracker.sessionsShared')} value={activity.sessions.toLocaleString(i18n.language)} unit={t('publicTracker.inMonths')} />
      <StatTile
        label={t('tracker.dashboard.streak')}
        value={String(streak.weeks)}
        unit={t('publicTracker.weeks', { count: streak.weeks })}
        note={t('publicTracker.streakNote', { count: weeklyTarget })}
      />
      <StatTile
        label={t('tracker.dashboard.hardestSend')}
        value={hardestSend ? gradeLabel(t, hardestSend.system, hardestSend.grade) : '–'}
        unit={hardestSend?.approxV ? t('tracker.dashboard.approx', { grade: hardestSend.approxV }) : undefined}
      />
      <StatTile
        label={lift ? t('publicTracker.bestLift', { lift: exerciseName(lift.exerciseId, lift.name).toLocaleLowerCase(i18n.language) }) : t('publicTracker.bestLiftNone')}
        value={lift ? `${formatKg(lift.weightKg)} kg` : '–'}
        unit={lift ? `× ${lift.reps}` : undefined}
      />
    </dl>
  )
}
