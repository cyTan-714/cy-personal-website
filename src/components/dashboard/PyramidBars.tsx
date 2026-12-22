import { useTranslation } from 'react-i18next'
import { gradeLabel, type GradePyramid } from '../../lib/tracker'

type Props = {
  pyramid: GradePyramid
}

// Sends per grade over the last 90 days, hardest at the top, each bar as wide as its share of the
// busiest grade. Under it: the hardest send (with its rough V-grade for BUMP's dots) and the hardest
// problem flashed. The dashboard shows it in a tile (PyramidTile), the public tracker in a clay card.
export default function PyramidBars({ pyramid }: Props) {
  const { t } = useTranslation()
  const { system } = pyramid
  const busiest = Math.max(1, ...pyramid.grades.map((row) => row.sends))
  const label = (grade: string) => gradeLabel(t, system, grade)

  return (
    <>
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
    </>
  )
}

// "V-scale · 90 days", beside the title
export function PyramidRange({ pyramid }: Props) {
  const { t } = useTranslation()
  return (
    <span className="text-xs text-slate-500 dark:text-slate-400">
      {t('tracker.dashboard.pyramidRange', { system: t(`tracker.grading.${pyramid.system}`), days: pyramid.days })}
    </span>
  )
}
