import { useTranslation } from 'react-i18next'
import { gradeLabel, type GradePyramid } from '../../lib/tracker'
import DashTile from './DashTile'

type Props = {
  pyramid: GradePyramid | null // null when there are no sends in the last 90 days
  className?: string
  emptyText?: string // what to say when there are none; the dashboard's own text asks you to log a session
}

// Your sends per grade over the last 90 days, hardest at the top, each bar as wide as its share of
// your busiest grade. Under it: your hardest send (with its rough V-grade for BUMP's dots) and the
// hardest problem you flashed.
export default function PyramidTile({ pyramid, className, emptyText }: Props) {
  const { t } = useTranslation()

  if (!pyramid) {
    return (
      <DashTile title={t('tracker.dashboard.pyramid')} className={className}>
        <p className="text-sm leading-relaxed">{emptyText ?? t('tracker.dashboard.noPyramid')}</p>
      </DashTile>
    )
  }

  const { system } = pyramid
  const busiest = Math.max(1, ...pyramid.grades.map((row) => row.sends))
  const label = (grade: string) => gradeLabel(t, system, grade)

  return (
    <DashTile
      title={t('tracker.dashboard.pyramid')}
      aside={
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {t('tracker.dashboard.pyramidRange', { system: t(`tracker.grading.${system}`), days: pyramid.days })}
        </span>
      }
      className={className}
    >
      <div
        role="img"
        aria-label={t('tracker.dashboard.pyramidLabel', {
          days: pyramid.days,
          counts: pyramid.grades.map((row) => `${label(row.grade)} ${row.sends}`).join(', '),
        })}
        className="flex flex-col gap-2"
      >
        {pyramid.grades.map((row) => (
          <div key={row.grade} aria-hidden="true" className="grid grid-cols-[3.5rem_minmax(0,1fr)_1.5rem] items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label(row.grade)}</span>
            <div className="flex h-5 justify-center">
              <span className="block rounded bg-accent-600 dark:bg-accent-400" style={{ width: `${(row.sends / busiest) * 100}%` }} />
            </div>
            <span className="text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">{row.sends}</span>
          </div>
        ))}
      </div>
      <p className="mt-auto pt-5 text-sm">
        {t('tracker.dashboard.hardestSend')}{' '}
        <strong className="font-semibold whitespace-nowrap text-slate-900 dark:text-white">{label(pyramid.hardestSend.grade)}</strong>
        {pyramid.hardestSend.approxV && ` ${t('tracker.dashboard.approx', { grade: pyramid.hardestSend.approxV })}`}
        {pyramid.hardestFlash && (
          <>
            {' · '}
            {t('tracker.dashboard.flashedUpTo')}{' '}
            <strong className="font-semibold whitespace-nowrap text-slate-900 dark:text-white">{label(pyramid.hardestFlash)}</strong>
          </>
        )}
      </p>
    </DashTile>
  )
}
