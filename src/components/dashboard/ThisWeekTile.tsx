import { useTranslation } from 'react-i18next'
import { addDays, daysBetween, formatDate, formatDistance, formatMetres, formatVolume, gradeLabel, type WeekSummary } from '../../lib/tracker'
import DashTile from './DashTile'

type Props = {
  week: WeekSummary
  today: string // today in Malaysia, like "2026-12-03"
  className?: string
}

const RADIUS = 56
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const trainedDot = 'bg-accent-600 text-white dark:bg-accent-400 dark:text-slate-950'
const restDot = 'bg-slate-100 dark:bg-slate-800'
const laterDot = 'border border-slate-200 dark:border-slate-700'
const todayRing = 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900'

// This week against your weekly target: a ring, the weight lifted and the boulders sent (and the
// distance run and hiked, once there is some), then a dot for each day, Monday to Sunday
export default function ThisWeekTile({ week, today, className }: Props) {
  const { t } = useTranslation()
  const range = `${formatDate(week.from, { day: 'numeric', month: 'short' })} – ${formatDate(week.to, { day: 'numeric', month: 'short' })}`
  const share = week.target > 0 ? Math.min(1, week.sessions / week.target) : 0
  const todayIndex = daysBetween(week.from, today)

  // "8% more than last week" when you've lifted more; otherwise last week's total, to aim for
  let comparison = null
  if (week.lastWeekLiftedKg > 0 && week.liftedKg > week.lastWeekLiftedKg) {
    const percent = Math.round(((week.liftedKg - week.lastWeekLiftedKg) / week.lastWeekLiftedKg) * 100)
    comparison = (
      <span className="text-sm font-medium text-accent-700 dark:text-accent-400">{t('tracker.dashboard.moreThanLastWeek', { percent })}</span>
    )
  } else if (week.lastWeekLiftedKg > 0) {
    comparison = (
      <span className="text-sm text-slate-500 dark:text-slate-400">
        {week.liftedKg === week.lastWeekLiftedKg
          ? t('tracker.dashboard.sameAsLastWeek')
          : t('tracker.dashboard.lastWeek', { volume: formatVolume(week.lastWeekLiftedKg) })}
      </span>
    )
  }

  return (
    <DashTile
      title={t('tracker.dashboard.thisWeek')}
      aside={<span className="text-sm text-slate-500 dark:text-slate-400">{range}</span>}
      className={className}
      compact
    >
      {/* Below sm the ring is smaller and the gaps tighter, so the numbers stay beside it, as on desktop */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-5 sm:gap-x-7">
        <div className="relative size-24 shrink-0 sm:size-33">
          <svg role="img" aria-label={t('tracker.dashboard.ringLabel', { done: week.sessions, target: week.target })} viewBox="0 0 132 132" className="size-full -rotate-90">
            <circle cx="66" cy="66" r={RADIUS} fill="none" strokeWidth="12" className="stroke-accent-100 dark:stroke-accent-400/15" />
            {share > 0 && (
              <circle
                cx="66"
                cy="66"
                r={RADIUS}
                fill="none"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - share)}
                className="stroke-accent-600 dark:stroke-accent-400"
              />
            )}
          </svg>
          <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl leading-none font-bold text-slate-900 sm:text-4xl dark:text-white">
              {week.sessions}
              <span className="text-slate-400 dark:text-slate-500">/{week.target}</span>
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('tracker.dashboard.sessionsWord', { count: week.target })}</span>
          </div>
        </div>
        <dl className="flex min-w-0 flex-[1_1_8rem] flex-col gap-3 sm:flex-[1_1_11rem] sm:gap-4">
          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.dashboard.lifted')}</dt>
            <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-xl font-semibold text-slate-900 sm:text-2xl dark:text-white">{formatVolume(week.liftedKg)}</span>
              {comparison}
            </dd>
          </div>
          {/* Runs and hikes only show once you've done one this week, so the tile stays as it was for
              members who only lift or climb */}
          {(week.runM ?? 0) + (week.hikeM ?? 0) > 0 && (
            <div>
              <dt className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.dashboard.onFoot')}</dt>
              <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-3">
                {(week.runM ?? 0) > 0 && (
                  <span className="inline-flex items-baseline gap-1.5">
                    <span aria-hidden="true" className="size-2 self-center rounded-full bg-sky-600 dark:bg-sky-400" />
                    <span className="font-display text-xl font-semibold text-slate-900 sm:text-2xl dark:text-white">{formatDistance(week.runM ?? 0)}</span>
                    <span className="text-sm">{t('tracker.dashboard.ran')}</span>
                  </span>
                )}
                {(week.hikeM ?? 0) > 0 && (
                  <span className="inline-flex items-baseline gap-1.5">
                    <span aria-hidden="true" className="size-2 self-center rounded-full bg-violet-600 dark:bg-violet-400" />
                    <span className="font-display text-xl font-semibold text-slate-900 sm:text-2xl dark:text-white">{formatDistance(week.hikeM ?? 0)}</span>
                    <span className="text-sm">{t('tracker.dashboard.hiked')}</span>
                  </span>
                )}
                {(week.climbM ?? 0) > 0 && <span className="text-sm">{t('tracker.foot.climbUp', { climb: formatMetres(week.climbM ?? 0) })}</span>}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.dashboard.bouldersSent')}</dt>
            <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-xl font-semibold text-slate-900 sm:text-2xl dark:text-white">{week.sends}</span>
              {week.hardestSend && (
                <span className="text-sm">
                  {t('tracker.dashboard.hardest', { grade: gradeLabel(t, week.hardestSend.system, week.hardestSend.grade) })}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <ol className="mt-5 grid grid-cols-7 gap-1">
        {week.sessionsByDay.map((count, index) => {
          const day = formatDate(addDays(week.from, index), { weekday: 'short' })
          const isToday = index === todayIndex
          const trained = count > 0
          const later = index > todayIndex
          let label = later ? day : t('tracker.dashboard.rest', { day })
          if (trained) label = t('tracker.dashboard.trained', { day })
          if (isToday) label = trained ? t('tracker.dashboard.todayTrained', { day }) : t('tracker.dashboard.today', { day })
          return (
            <li key={index} className="flex flex-col items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`flex size-8 items-center justify-center rounded-full sm:size-9 ${trained ? trainedDot : later ? laterDot : restDot} ${isToday ? todayRing : ''}`}
              >
                {trained && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </span>
              <span className={`text-xs ${isToday ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                <span aria-hidden="true">{day}</span>
                <span className="sr-only">{label}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </DashTile>
  )
}
