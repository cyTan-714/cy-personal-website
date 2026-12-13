import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import type { PublicLift, PublicSend } from '../../lib/publicTracker'
import { formatKg, gradeLabel } from '../../lib/tracker'
import DashTile from '../dashboard/DashTile'

type Props = {
  lifts: PublicLift[] // bench press, squat and deadlift, the ones that have a set
  hardestSend: PublicSend | null
}

const row = 'flex items-baseline justify-between gap-3 py-2.5'
const value = 'font-display text-base font-semibold whitespace-nowrap text-slate-900 dark:text-white'

// The best set of each record lift, then the hardest send. The dashboard's records tile is a different
// thing: the latest records you set, as they happened.
export default function RecordsTile({ lifts, hardestSend }: Props) {
  const { t } = useTranslation()

  return (
    <DashTile title={t('tracker.dashboard.records')}>
      {lifts.length === 0 && !hardestSend ? (
        <p className="text-sm leading-relaxed">{t('publicTracker.noRecords')}</p>
      ) : (
        <dl className="-my-2.5 divide-y divide-slate-100 dark:divide-slate-800">
          {lifts.map((lift) => (
            <div key={lift.exerciseId} className={row}>
              <dt className="text-sm">{exerciseName(lift.exerciseId, lift.name)}</dt>
              <dd className={value}>
                {formatKg(lift.weightKg)} kg × {lift.reps}
              </dd>
            </div>
          ))}
          {hardestSend && (
            <div className={row}>
              <dt className="text-sm">{t('tracker.dashboard.hardestSend')}</dt>
              <dd className={value}>{gradeLabel(t, hardestSend.system, hardestSend.grade)}</dd>
            </div>
          )}
        </dl>
      )}
    </DashTile>
  )
}
