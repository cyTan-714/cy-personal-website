import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { accentButton, rowIconButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import DragGrip from '../components/tracker/DragGrip'
import WorkoutCard from '../components/tracker/WorkoutCard'
import WorkoutSheet from '../components/tracker/WorkoutSheet'
import { useDragReorder } from '../hooks/useDragReorder'
import { usePageMeta } from '../hooks/usePageMeta'
import { useStartSession } from '../hooks/useStartSession'
import { moveItem } from '../lib/dragOrder'
import { getWorkouts, reorderWorkouts, type WorkoutListItem } from '../lib/tracker'

type Filter = 'all' | 'yours' | 'starters'

const chip = 'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition'
const chipOn = 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
const chipOff =
  'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700'
const countBadge = 'rounded-full bg-slate-500/20 px-1.5 text-xs font-semibold'

// Your workouts, in your order, as cover cards. Tapping one opens its sheet (exercises, Edit, Start);
// the round button starts it straight away. "Edit order" swaps the cards for plain rows you drag, or
// move with the arrows, the way the whole list used to look.
export default function Workouts() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.workouts.title') })
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  // reordering: a new order is being saved. ordering: "Edit order" is on.
  const [reordering, setReordering] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<number | null>(null)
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

  const starterCount = workouts?.filter((workout) => workout.isStarter).length ?? 0
  const yoursCount = (workouts?.length ?? 0) - starterCount
  // The chips only help when there's something to tell apart: the starter copies older accounts have
  // beside workouts of their own. A new account has no starters, so it never sees them.
  const showChips = starterCount > 0 && yoursCount > 0
  const shown =
    workouts?.filter((workout) =>
      !showChips || filter === 'all' ? true : filter === 'starters' ? workout.isStarter : !workout.isStarter,
    ) ?? []
  const open = workouts?.find((workout) => workout.id === openId) ?? null

  return (
    <div className="gym-beside space-y-8">
      <meta name="robots" content="noindex" />
      {/* Computers (Part 139): Home's old gym scene beside the heading, day or night with the theme */}
      <div aria-hidden="true" className="gym-scene" />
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
        <section aria-label={t('tracker.workouts.title')} className="max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {showChips && !ordering ? (
              <div role="group" aria-label={t('tracker.workouts.filterLabel')} className="flex flex-wrap gap-2">
                {(
                  [
                    ['all', t('tracker.workouts.filterAll'), workouts.length],
                    ['yours', t('tracker.workouts.filterYours'), yoursCount],
                    ['starters', t('tracker.workouts.filterStarters'), starterCount],
                  ] as const
                ).map(([value, label, count]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    className={`${chip} ${filter === value ? chipOn : chipOff}`}
                  >
                    {label}
                    <span className={countBadge}>{count}</span>
                  </button>
                ))}
              </div>
            ) : (
              <span />
            )}
            {workouts.length > 1 && (
              <button
                type="button"
                aria-pressed={ordering}
                onClick={() => setOrdering((on) => !on)}
                className={ordering ? accentButton : secondaryButton}
              >
                {ordering ? t('tracker.workouts.doneOrder') : t('tracker.workouts.editOrder')}
              </button>
            )}
          </div>

          {ordering ? (
            <>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.workouts.orderHint')}</p>
              <ol ref={listRef} className={`max-w-2xl space-y-2 ${drag ? 'select-none' : ''}`}>
                {workouts.map((workout, index) => (
                  <li
                    key={workout.id}
                    {...itemProps(index)}
                    className={`${plainTile} flex items-center gap-2 py-2 pr-2 pl-1.5 ${
                      drag?.from === index
                        ? 'relative z-10 shadow-lg ring-2 ring-accent-600/40 dark:ring-accent-400/40'
                        : drag
                          ? 'transition-[translate] duration-150'
                          : ''
                    }`}
                  >
                    <DragGrip disabled={reordering} {...gripProps(index)} />
                    <span className="min-w-0 flex-1 truncate font-semibold text-slate-900 dark:text-white">{workout.name}</span>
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
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {shown.map((workout) => (
                <WorkoutCard
                  key={workout.id}
                  workout={workout}
                  starting={startingId === workout.id}
                  disabled={startingId !== null}
                  onOpen={() => setOpenId(workout.id)}
                  onStart={() => start('live', workout)}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {open && (
        <WorkoutSheet
          workout={open}
          starting={startingId === open.id}
          disabled={startingId !== null}
          onStart={() => start('live', open)}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  )
}
