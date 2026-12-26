import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { exerciseName } from '../../lib/builtInNames'
import { dayLabel, formatKg, gradeLabel, sportRecordGain, sportRecordValue, type PersonalRecord } from '../../lib/tracker'
import DashTile from './DashTile'

type Props = {
  records: PersonalRecord[] // newest first
  className?: string
}

const SHOWN = 5

// Your latest personal records, each linking to the session that set it: gym sets that beat your
// best, the first time you sent a grade, and run, hike, swim and ride records
export default function RecordsTile({ records, className }: Props) {
  const { t } = useTranslation()

  // What it beat by: "+2.5 kg", "+1 rep", "first 7 dots", or "1:00 faster than your best"
  function gain(record: PersonalRecord) {
    if (record.type === 'sport') return sportRecordGain(t, record)
    if (record.type === 'bouldering') {
      return t('tracker.dashboard.firstGrade', { grade: gradeLabel(t, record.gradeSystem, record.grade) })
    }
    const kg = Math.round((record.weightKg - record.previousWeightKg) * 100) / 100
    return kg > 0
      ? t('tracker.dashboard.recordKg', { value: formatKg(kg) })
      : t('tracker.dashboard.recordReps', { count: record.reps - record.previousReps })
  }

  return (
    <DashTile
      title={t('tracker.dashboard.records')}
      aside={<span className="text-xs text-slate-500 dark:text-slate-400">{t('tracker.dashboard.newestFirst')}</span>}
      className={className}
    >
      {records.length === 0 ? (
        <p className="text-sm leading-relaxed">{t('tracker.dashboard.noRecords')}</p>
      ) : (
        <ul className="-my-1.5">
          {records.slice(0, SHOWN).map((record) => (
            <li key={`${record.sessionId}-${record.type === 'gym' ? record.exerciseId : record.type === 'sport' ? record.kind : 'climb'}`}>
              <Link to={`/dashboard/sessions/${record.sessionId}`} className="group flex min-h-12 items-center gap-3 py-1.5">
                <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                    <path d="M4 22h16" />
                    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-900 group-hover:text-accent-700 dark:text-white dark:group-hover:text-accent-400">
                    {record.type === 'gym'
                      ? exerciseName(record.exerciseId, record.name)
                      : record.type === 'sport'
                        ? t(`tracker.foot.records.${record.kind}`)
                        : t('tracker.dashboard.hardestSendRecord')}
                  </span>
                  {/* When it doesn't fit on one line, it breaks between the day and the gain, not inside them */}
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    <span className="whitespace-nowrap">{dayLabel(record.startedAt)}</span> ·{' '}
                    <span className="whitespace-nowrap">{gain(record)}</span>
                  </span>
                </span>
                <span className="font-display font-semibold whitespace-nowrap text-slate-900 tabular-nums dark:text-white">
                  {record.type === 'gym'
                    ? t('tracker.dashboard.setValue', { weight: formatKg(record.weightKg), reps: record.reps })
                    : record.type === 'sport'
                      ? sportRecordValue(record.kind, record.value)
                      : gradeLabel(t, record.gradeSystem, record.grade)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashTile>
  )
}
