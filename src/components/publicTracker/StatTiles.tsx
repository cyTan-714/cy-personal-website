import { useTranslation } from 'react-i18next'
import type { PublicTracker } from '../../lib/publicTracker'
import { formatKg, gradeLabel } from '../../lib/tracker'
import { tile } from '../layoutStyles'

type Props = {
  page: PublicTracker
}

type StatProps = {
  label: string
  value: string
  unit?: string // small, beside the number
  note?: string // smaller still, under it
}

// One headline number with its label
function Stat({ label, value, unit, note }: StatProps) {
  return (
    <div className={`${tile} p-5`}>
      <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1">
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">{value}</span>
          {unit && <span className="text-sm text-slate-500 dark:text-slate-400">{unit}</span>}
        </span>
        {note && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{note}</span>}
      </dd>
    </div>
  )
}

// The four numbers at the top: the sessions shared in the last 12 months, the streak, the hardest send
// and the best of the record lifts (bench press, when there is one)
export default function StatTiles({ page }: Props) {
  const { t, i18n } = useTranslation()
  const { activity, streak, weeklyTarget, hardestSend, lifts } = page
  const [lift] = lifts

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Stat label={t('publicTracker.sessionsShared')} value={activity.sessions.toLocaleString(i18n.language)} unit={t('publicTracker.inMonths')} />
      <Stat
        label={t('tracker.dashboard.streak')}
        value={String(streak.weeks)}
        unit={t('publicTracker.weeks', { count: streak.weeks })}
        note={t('publicTracker.streakNote', { count: weeklyTarget })}
      />
      <Stat
        label={t('tracker.dashboard.hardestSend')}
        value={hardestSend ? gradeLabel(t, hardestSend.system, hardestSend.grade) : '–'}
        unit={hardestSend?.approxV ? t('tracker.dashboard.approx', { grade: hardestSend.approxV }) : undefined}
      />
      <Stat
        label={lift ? t('publicTracker.bestLift', { lift: lift.name.toLocaleLowerCase(i18n.language) }) : t('publicTracker.bestLiftNone')}
        value={lift ? `${formatKg(lift.weightKg)} kg` : '–'}
        unit={lift ? `× ${lift.reps}` : undefined}
      />
    </dl>
  )
}
