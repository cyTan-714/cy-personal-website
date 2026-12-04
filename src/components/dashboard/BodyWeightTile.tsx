import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { dayLabel, daysBetween, formatDate, formatWeight, formatWeightChange, goalProgress, type WeightOverview } from '../../lib/tracker'
import { secondaryButton } from '../buttonStyles'
import DashTile from './DashTile'

type Props = {
  weight: WeightOverview
  className?: string
}

const tileLink = 'mt-auto pt-4 text-sm font-medium text-accent-700 hover:underline dark:text-accent-400'

// Your latest weigh-in, how far it's moved since your goal started, the last 12 weeks' 7-day
// average as a small line, and how far along the goal you are
export default function BodyWeightTile({ weight, className }: Props) {
  const { t } = useTranslation()
  const { latest, goal, entries } = weight

  if (!latest) {
    return (
      <DashTile title={t('tracker.dashboard.bodyWeight')} className={className}>
        <p className="text-sm leading-relaxed">{t('tracker.dashboard.noWeighIns')}</p>
        <div className="mt-auto pt-4">
          <Link to="/dashboard/weight" className={secondaryButton}>
            {t('tracker.dashboard.logWeight')}
          </Link>
        </div>
      </DashTile>
    )
  }

  const change = goal ? Math.round((latest.weightKg - goal.startKg) * 10) / 10 : 0
  // A change the way your goal points shows in the accent colour
  const onTrack = goal !== null && ((goal.direction === 'gain' && change > 0) || (goal.direction === 'lose' && change < 0))
  const progress = goal ? goalProgress(goal, latest.weightKg) : null

  // The 7-day average as a line, from the chart's first day to its last
  const total = Math.max(1, daysBetween(weight.from, weight.to))
  const averages = entries.map((entry) => entry.averageKg)
  const low = Math.min(...averages)
  const high = Math.max(...averages)
  const spread = Math.max(0.5, high - low)
  const points = entries.map((entry) => ({
    x: (daysBetween(weight.from, entry.date) / total) * 100,
    y: 90 - ((entry.averageKg - low) / spread) * 80,
  }))
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join('')
  const area = points.length > 1 ? `${line}L${points[points.length - 1].x} 100L${points[0].x} 100Z` : ''

  return (
    <DashTile
      title={t('tracker.dashboard.bodyWeight')}
      aside={
        goal && (
          <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-medium text-accent-800 dark:bg-accent-400/10 dark:text-accent-300">
            {t(`tracker.dashboard.goalPill.${goal.direction}`)}
          </span>
        )
      }
      className={className}
    >
      <p className="flex items-baseline gap-1.5">
        <span className="font-display text-4xl leading-none font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
          {formatWeight(latest.weightKg)}
        </span>
        <span className="font-semibold text-slate-900 dark:text-white">kg</span>
      </p>
      <p className={`mt-2 text-sm font-medium ${onTrack ? 'text-accent-700 dark:text-accent-400' : 'text-slate-500 dark:text-slate-400'}`}>
        {goal
          ? t('tracker.dashboard.sinceStart', {
              change: formatWeightChange(change),
              date: formatDate(goal.startDate, { day: 'numeric', month: 'short' }),
            })
          : t('tracker.dashboard.loggedOn', { day: dayLabel(latest.date) })}
      </p>

      {points.length > 1 && (
        <svg
          role="img"
          aria-label={t('tracker.dashboard.trendLabel', {
            from: formatWeight(averages[0]),
            to: formatWeight(averages[averages.length - 1]),
          })}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="mt-3 h-14 w-full overflow-visible"
        >
          <path d={area} className="fill-accent-600/10 dark:fill-accent-400/10" />
          <path
            d={line}
            fill="none"
            className="stroke-accent-600 dark:stroke-accent-400"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {goal && progress && goal.direction !== 'keep' && (
        <div className="mt-3">
          <div className="flex justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{t('tracker.dashboard.startKg', { weight: formatWeight(goal.startKg) })}</span>
            <span>{t('tracker.dashboard.goalKg', { weight: formatWeight(goal.targetKg) })}</span>
          </div>
          <div
            role="img"
            aria-label={t('tracker.dashboard.goalProgress', {
              percent: Math.round(progress.share * 100),
              start: formatWeight(goal.startKg),
              target: formatWeight(goal.targetKg),
            })}
            className="mt-1.5 h-2 rounded-full bg-accent-100 dark:bg-accent-400/15"
          >
            <div className="h-full rounded-full bg-accent-600 dark:bg-accent-400" style={{ width: `${Math.round(progress.share * 100)}%` }} />
          </div>
        </div>
      )}
      {goal?.direction === 'keep' && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('tracker.dashboard.keepAround', { weight: formatWeight(goal.targetKg) })}</p>
      )}

      <Link to="/dashboard/weight" className={tileLink}>
        {t('tracker.dashboard.openWeight')} <span aria-hidden="true">→</span>
      </Link>
    </DashTile>
  )
}
