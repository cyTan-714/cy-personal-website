import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { dayLabel, daysBetween, formatDate, formatWeight, formatWeightChange, goalProgress, type WeightOverview } from '../../lib/tracker'
import { secondaryButton } from '../buttonStyles'
import DashTile from './DashTile'

type Props = {
  weight: WeightOverview
  className?: string
}

// "Open body weight →" at the bottom. Below sm the tile is half a phone wide, so the line is hidden and
// the link instead covers the whole tile (absolute, inset-0): tapping anywhere on it opens the page.
// Screen readers still hear "Open body weight".
const tileLink =
  'mt-auto pt-4 text-sm font-medium text-accent-700 hover:underline max-sm:absolute max-sm:inset-0 max-sm:rounded-2xl dark:text-accent-400'

// Your latest weigh-in, how far it's moved since your goal started, the last 12 weeks' 7-day
// average as a small line, and how far along the goal you are
export default function BodyWeightTile({ weight, className }: Props) {
  const { t } = useTranslation()
  const { latest, goal, entries } = weight

  if (!latest) {
    return (
      <DashTile title={t('tracker.dashboard.bodyWeight')} className={className} compact>
        <p className="text-sm leading-relaxed">{t('tracker.dashboard.noWeighIns')}</p>
        <div className="mt-auto pt-4">
          <Link to="/dashboard/weight" className={`${secondaryButton} w-full justify-center text-center`}>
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
      className={`relative ${className ?? ''}`}
      compact
    >
      <p className="flex items-baseline gap-1.5">
        <span className="font-display text-3xl leading-none sm:text-4xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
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

      {/* Only with two or more weigh-ins in the chart's 12 weeks. Hidden below sm: the tile is half a phone
          wide there, and the line made it (and Streak beside it) much taller for little to see */}
      {points.length > 1 && (
        <svg
          role="img"
          aria-label={t('tracker.dashboard.trendLabel', {
            from: formatWeight(averages[0]),
            to: formatWeight(averages[averages.length - 1]),
          })}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="desk-hide mt-3 h-14 w-full overflow-visible max-sm:hidden"
        >
          <path d={area} className="fill-accent-600/10 dark:fill-accent-400/10" />
          <path
            d={line}
            fill="none"
            className="phone-arc stroke-accent-600 dark:stroke-accent-400"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {goal && progress && goal.direction !== 'keep' && (
        <div className="mt-3">
          <div className="flex flex-wrap justify-between gap-x-2 text-xs text-slate-500 dark:text-slate-400">
            {/* Below sm, just the weights at each end ("64.2 kg", "68.0 kg"), so they fit on one line; the
                bar's label still reads out the start and the goal, and the weight page has them in full */}
            <span>
              <span className="max-sm:hidden">{t('tracker.dashboard.startKg', { weight: formatWeight(goal.startKg) })}</span>
              <span className="sm:hidden">{t('tracker.weight.pointValue', { weight: formatWeight(goal.startKg) })}</span>
            </span>
            <span>
              <span className="max-sm:hidden">{t('tracker.dashboard.goalKg', { weight: formatWeight(goal.targetKg) })}</span>
              <span className="sm:hidden">{t('tracker.weight.pointValue', { weight: formatWeight(goal.targetKg) })}</span>
            </span>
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

      <Link to="/dashboard/weight" className={`${tileLink} desk-hide`}>
        <span className="max-sm:sr-only">
          {t('tracker.dashboard.openWeight')} <span aria-hidden="true">→</span>
        </span>
      </Link>
    </DashTile>
  )
}
