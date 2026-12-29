import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { rowIconButton } from '../components/buttonStyles'
import Dialog from '../components/Dialog'
import Scene from '../components/scene/Scene'
import ScenePip from '../components/scene/ScenePip'
import DragGrip from '../components/tracker/DragGrip'
import WorkoutRack from '../components/tracker/WorkoutRack'
import WorkoutSheet from '../components/tracker/WorkoutSheet'
import { useDragReorder } from '../hooks/useDragReorder'
import { usePageMeta } from '../hooks/usePageMeta'
import { useStartSession } from '../hooks/useStartSession'
import { moveItem } from '../lib/dragOrder'
import { getWorkouts, reorderWorkouts, type WorkoutListItem } from '../lib/tracker'

type Filter = 'all' | 'yours' | 'starters'

// Your workouts, in your order, as kettlebells on the rack in Pip's gym (Part 152). Tapping one opens its sheet (exercises,
// Edit, Start); the round button starts it straight away. "Edit order" opens the list as plain rows you drag, or move with
// the arrows.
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
  const shown = (workouts ?? [])
    .map((workout, colour) => ({ workout, colour }))
    .filter(({ workout }) => (!showChips || filter === 'all' ? true : filter === 'starters' ? workout.isStarter : !workout.isStarter))
  const open = workouts?.find((workout) => workout.id === openId) ?? null

  return (
    <>
      <Scene look="gym" title={t('tracker.workouts.title')}>
        <Link to="/dashboard/workouts/new" className="scene-add">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
            <path d="M5 12h14M12 5v14" />
          </svg>
          <span>{t('tracker.workouts.new')}</span>
        </Link>

        <div className="gym-face">
          {(error || startError) && (
            <p role="alert" className="scene-note scene-problem">
              {startError ?? error}
            </p>
          )}
          {!workouts && !error && (
            <div aria-live="polite" className="scene-note">
              <p>{t('tracker.workouts.loading')}</p>
              <p>{t('auth.wakeNote')}</p>
            </div>
          )}
          {workouts?.length === 0 && <p className="scene-note">{t('tracker.workouts.empty')}</p>}

          {workouts && workouts.length > 0 && (
            <>
              {(showChips || workouts.length > 1) && (
                <div className="rack-tools">
                  {showChips && (
                    <div role="group" aria-label={t('tracker.workouts.filterLabel')} className="rack-chips">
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
                          className="rack-chip"
                        >
                          {label}
                          <span>{count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {workouts.length > 1 && (
                    <button type="button" onClick={() => setOrdering(true)} className="rack-order">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3" />
                      </svg>
                      <span>{t('tracker.workouts.editOrder')}</span>
                    </button>
                  )}
                </div>
              )}
              {/* a key for each filter, so another one starts at the first rack */}
              <WorkoutRack
                key={filter}
                workouts={shown}
                startingId={startingId}
                onOpen={(workout) => setOpenId(workout.id)}
                onStart={(workout) => start('live', workout)}
              />
            </>
          )}
        </div>
        <ScenePip move="lift" className="gym-pip" />
      </Scene>

      {ordering && workouts && (
        <Dialog
          title={t('tracker.workouts.editOrder')}
          onClose={() => setOrdering(false)}
          sheet
          rise
          wood
          footer={
            <button type="button" onClick={() => setOrdering(false)} className="clay-button clay-orange w-full">
              {t('tracker.workouts.doneOrder')}
            </button>
          }
        >
          <p className="text-sm font-medium">{t('tracker.workouts.orderHint')}</p>
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-red-800">
              {error}
            </p>
          )}
          <ol ref={listRef} className={`cream order-rows ${drag ? 'select-none' : ''}`}>
            {workouts.map((workout, index) => (
              <li
                key={workout.id}
                {...itemProps(index)}
                className={`order-row ${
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
        </Dialog>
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
    </>
  )
}
