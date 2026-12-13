import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { accentButton, rowIconButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import DragGrip from '../components/tracker/DragGrip'
import { useDragReorder } from '../hooks/useDragReorder'
import { builtInName } from '../lib/builtInNames'
import { usePageMeta } from '../hooks/usePageMeta'
import { useStartSession } from '../hooks/useStartSession'
import { moveItem } from '../lib/dragOrder'
import { formatDay, getWorkouts, reorderWorkouts, type WorkoutListItem } from '../lib/tracker'

const badge = 'rounded-full border px-2 py-0.5 text-xs font-semibold'
const ownBadge = `${badge} border-accent-700/40 text-accent-700 dark:border-accent-400/40 dark:text-accent-400`
const starterBadge = `${badge} border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400`

// A smaller accent button that fits beside a workout's name
const startButton =
  'inline-flex min-h-11 shrink-0 items-center rounded-xl border border-accent-700/40 px-3.5 text-sm font-semibold text-accent-700 transition hover:bg-accent-50 disabled:cursor-wait disabled:opacity-60 dark:border-accent-400/40 dark:text-accent-400 dark:hover:bg-accent-400/10'

// Your workouts, in your order. Each one opens its edit page; drag its grip, or use the arrows, to move it.
export default function Workouts() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.workouts.title') })
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reordering, setReordering] = useState(false)
  const { start, startingId, error: startError } = useStartSession()
  const { listRef, drag, gripProps, itemProps } = useDragReorder(move, reordering)

  useEffect(() => {
    let cancelled = false
    getWorkouts()
      .then((list) => {
        if (!cancelled) setWorkouts(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Moves a workout to another place, by dragging or with the arrows. The list changes straight away
  // and goes back if the save fails. Moving waits until the save is done, so two moves can't cross.
  function move(from: number, to: number) {
    if (!workouts) return
    const before = workouts
    const after = moveItem(workouts, from, to)

    setWorkouts(after)
    setError(null)
    setReordering(true)
    reorderWorkouts(after.map((workout) => workout.id))
      .catch((err: unknown) => {
        setWorkouts(before)
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => setReordering(false))
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/more">{t('tracker.tabs.more')}</BackLink>
      <PageHeader title={t('tracker.workouts.title')} intro={t('tracker.workouts.intro')}>
        <div className="flex flex-wrap gap-3">
          <Link to="/dashboard/workouts/new" className={accentButton}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            {t('tracker.workouts.new')}
          </Link>
          <Link to="/dashboard/settings" className={secondaryButton}>
            {t('tracker.openSettings')}
          </Link>
        </div>
      </PageHeader>

      {(error || startError) && (
        <p role="alert" className={formError}>
          {startError ?? error}
        </p>
      )}

      {!workouts && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.workouts.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {workouts?.length === 0 && <p className="text-slate-500 dark:text-slate-400">{t('tracker.workouts.empty')}</p>}

      {workouts && workouts.length > 0 && (
        <ol ref={listRef} className={`max-w-2xl space-y-3 ${drag ? 'select-none' : ''}`}>
          {workouts.map((workout, index) => (
            <li
              key={workout.id}
              {...itemProps(index)}
              className={`${tile} flex items-center gap-2 py-3 pr-2 pl-1.5 ${
                drag?.from === index
                  ? 'relative z-10 shadow-lg ring-2 ring-accent-600/40 dark:ring-accent-400/40'
                  : drag
                    ? 'transition-[translate] duration-150'
                    : ''
              }`}
            >
              <DragGrip disabled={reordering} {...gripProps(index)} />
              <Link to={`/dashboard/workouts/${workout.id}`} className="group min-w-0 flex-1 py-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-semibold text-slate-900 group-hover:text-accent-700 dark:text-white dark:group-hover:text-accent-400">
                    {workout.name}
                  </span>
                  <span className={workout.isStarter ? starterBadge : ownBadge}>
                    {workout.isStarter ? t('tracker.workouts.starter') : t('tracker.workouts.yours')}
                  </span>
                </span>
                <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">
                  {t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length })}
                  {' · '}
                  {workout.lastDoneAt
                    ? t('tracker.workouts.lastDone', { date: formatDay(workout.lastDoneAt) })
                    : t('tracker.workouts.notDoneYet')}
                </span>
                <span className="mt-1 block truncate text-sm">{workout.exerciseNames.map(builtInName).join(', ')}</span>
              </Link>
              <button
                type="button"
                aria-label={t('tracker.workouts.startLabel', { name: workout.name })}
                disabled={startingId !== null}
                onClick={() => start('live', workout)}
                className={startButton}
              >
                {startingId === workout.id ? t('tracker.workouts.starting') : t('tracker.workouts.start')}
              </button>
              <div className="flex shrink-0 flex-col">
                <button
                  type="button"
                  aria-label={t('tracker.workouts.moveUp', { name: workout.name })}
                  disabled={index === 0 || reordering}
                  onClick={() => move(index, index - 1)}
                  className={rowIconButton}
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m18 15-6-6-6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={t('tracker.workouts.moveDown', { name: workout.name })}
                  disabled={index === workouts.length - 1 || reordering}
                  onClick={() => move(index, index + 1)}
                  className={rowIconButton}
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
