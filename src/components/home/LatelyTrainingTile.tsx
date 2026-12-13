import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLatelyTraining, type TrainingState } from '../../hooks/useLatelyTraining'
import { GRID_WEEKS, type DayLevel, type LastSession, type TrainingSummary } from '../../lib/latelyTraining'
import SectionHeading from '../SectionHeading'
import { secondaryButton } from '../buttonStyles'
import { tile } from '../layoutStyles'

type Props = {
  className?: string // where the tile sits in the grid, decided by the homepage
}

// The colour of a day's square, from rest to a long session. Days still to come this week are outlined.
const levelClasses: Record<DayLevel, string> = {
  [-1]: 'ring-1 ring-inset ring-slate-200 dark:ring-slate-800',
  0: 'bg-slate-200/70 dark:bg-slate-800',
  1: 'bg-accent-200 dark:bg-accent-900',
  2: 'bg-accent-400 dark:bg-accent-700',
  3: 'bg-accent-600 dark:bg-accent-400',
}

// The dot and words beside the heading, like the Live API tile's
const statusStyles = {
  loading: 'bg-amber-500 motion-safe:animate-pulse',
  ready: 'bg-emerald-500',
  empty: 'bg-slate-400 dark:bg-slate-500',
  error: 'bg-red-500',
}

// My latest training, live from the API: the streak, this week against my target, 12 weeks of days
// and the last session I shared. The free server may be asleep, so the tile first shows grey shapes
// where everything will go, then says it's waking up, and offers Try again if it never answers.
export default function LatelyTrainingTile({ className = '' }: Props) {
  const { t } = useTranslation()
  const { ref, state, tryAgain } = useLatelyTraining()

  const status = statusOf(state)
  const statusText = {
    loading: state.status === 'loading' && state.waking ? t('home.training.waking') : t('home.training.loading'),
    ready: t('home.training.live'),
    empty: t('home.training.notShared'),
    error: t('home.training.noReply'),
  }[status]

  return (
    <section ref={ref} className={`${tile} flex flex-col gap-5 p-6 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <SectionHeading>{t('home.training.title')}</SectionHeading>
        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 dark:text-slate-400">
          <span className={`size-2 rounded-full ${statusStyles[status]}`} />
          {statusText}
        </span>
      </div>

      {state.status === 'ready' ? (
        <Summary summary={state.summary} />
      ) : state.status === 'empty' ? (
        <p className="text-sm leading-relaxed">{t('home.training.notSharedText')}</p>
      ) : state.status === 'error' ? (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed">{t('home.training.errorText')}</p>
          <button type="button" onClick={tryAgain} className={secondaryButton}>
            {t('home.training.tryAgain')}
          </button>
        </div>
      ) : (
        <Placeholder waking={state.status === 'loading' && state.waking} />
      )}

      {/* mt-auto: when the grid stretches this tile, the link stays at the bottom */}
      <Link
        to="/tracker"
        className="mt-auto inline-flex min-h-11 items-center self-start text-sm font-medium text-accent-700 hover:underline dark:text-accent-300"
      >
        {t('home.training.seeAll')} <span aria-hidden="true" className="ml-1">→</span>
      </Link>
    </section>
  )
}

// 'waiting' looks the same as loading: the visitor can't tell the request hasn't started yet
function statusOf(state: TrainingState): keyof typeof statusStyles {
  if (state.status === 'waiting') return 'loading'
  return state.status
}

function Summary({ summary }: { summary: TrainingSummary }) {
  const { t } = useTranslation()
  return (
    <>
      {/* The streak on the left, the 12 weeks on the right: the grid takes a fixed share of the width
          and its squares grow or shrink with it, so both fit side by side on any screen */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2">
            <span className="font-display text-4xl leading-none font-bold tracking-tight text-slate-900 dark:text-white">{summary.streakWeeks}</span>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600 dark:text-amber-300">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
            </svg>
          </p>
          <p className="mt-1 font-medium text-slate-900 dark:text-white">{t('home.training.streak', { count: summary.streakWeeks })}</p>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t('home.training.thisWeek', { done: summary.thisWeek, target: summary.target })}
          </p>
        </div>
        <WeeksGrid weeks={summary.weeks} label={t('home.training.gridLabel', { count: summary.sessions, weeks: GRID_WEEKS })} />
      </div>

      {summary.last ? <LastShared last={summary.last} /> : <p className="text-sm">{t('home.training.nothingYet')}</p>}
    </>
  )
}

// Weeks as columns, Monday at the top, like the activity grid on the Tracker page but only 12 weeks
function WeeksGrid({ weeks, label, loading = false }: { weeks: DayLevel[][]; label: string; loading?: boolean }) {
  return (
    <div role="img" aria-label={label} className="grid w-[46%] max-w-48 shrink-0 grid-flow-col grid-cols-12 grid-rows-7 gap-[3px]">
      {weeks.flatMap((days, week) =>
        days.map((day, index) => (
          <span
            key={`${week}-${index}`}
            className={`aspect-square rounded-[2px] ${loading ? 'bg-slate-200 motion-safe:animate-pulse dark:bg-slate-800' : levelClasses[day]}`}
          />
        )),
      )}
    </div>
  )
}

function LastShared({ last }: { last: LastSession }) {
  const { t, i18n } = useTranslation()
  const when =
    last.daysAgo === 0 ? t('home.training.today') : last.daysAgo === 1 ? t('home.training.yesterday') : t('home.training.daysAgo', { count: last.daysAgo })
  const tonnes = (last.volumeKg / 1000).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const km = (last.distanceM / 1000).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const number =
    last.type === 'gym'
      ? t('home.training.lifted', { value: tonnes })
      : last.type === 'bouldering'
        ? t('home.training.sends', { count: last.sends })
        : t(`home.training.${last.type}`, { value: km })
  return (
    <div className="rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
      <p className="text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">{t('home.training.lastShared')}</p>
      <p className="mt-1 flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
        {last.title}
        {last.hasRecord && (
          <span className="inline-flex h-5 items-center rounded-md bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950">
            <span aria-hidden="true">{t('home.training.pr')}</span>
            <span className="sr-only">{t('home.training.prLabel')}</span>
          </span>
        )}
      </p>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {when} · {number}
      </p>
    </div>
  )
}

// Grey shapes where the streak, grid and last session will go, so the tile keeps its size and nothing
// jumps when the data arrives. Once the server is clearly asleep, a line says why it's taking a while.
function Placeholder({ waking }: { waking: boolean }) {
  const { t } = useTranslation()
  const empty: DayLevel[][] = Array.from({ length: GRID_WEEKS }, () => Array<DayLevel>(7).fill(0))
  const block = 'rounded-md bg-slate-200 motion-safe:animate-pulse dark:bg-slate-800'
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <span className={`block h-9 w-16 ${block}`} />
          <span className={`block h-4 w-32 max-w-full ${block}`} />
          <span className={`block h-3.5 w-40 max-w-full ${block}`} />
        </div>
        <WeeksGrid weeks={empty} label={t('home.training.loading')} loading />
      </div>
      <div aria-live="polite" className="rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
        {waking ? (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t('home.training.wakingText')}</p>
        ) : (
          <div className="space-y-2 py-0.5">
            <span className={`block h-3 w-20 ${block} dark:bg-slate-700`} />
            <span className={`block h-4 w-40 ${block} dark:bg-slate-700`} />
          </div>
        )}
      </div>
    </>
  )
}
