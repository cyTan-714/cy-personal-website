import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import { allSetsDone, exerciseSummary } from '../../lib/liveLog'
import { describeSets, recordSetIndex, type PendingExercise, type PendingSession } from '../../lib/pendingSession'
import { recordBadge } from './trackerStyles'

type Props = {
  exercises: PendingExercise[]
  mode: PendingSession['mode']
  openIndex: number // the exercise that's open above the list, left out of it
  onOpen: (index: number) => void
  addLabel: string | null // the last row's text ("Add an exercise"), or null for no last row
  onAdd: () => void
  // The open exercise, drawn in its own place among the rows, so the list keeps its order (a session
  // added afterwards). Left out, the list is only the other exercises (live, where the open one sits
  // above it, as on the board).
  children?: ReactNode
}

const box =
  'divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 max-sm:space-y-2.5 max-sm:divide-y-0 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:dark:bg-transparent'

// On phones (Part 103) each exercise is a small tile of its own, in the same clay look as the open one
const rowTile =
  'phone-slab max-sm:rounded-[22px] max-sm:border max-sm:border-slate-200 max-sm:bg-white max-sm:px-4 max-sm:py-2.5 max-sm:dark:border-slate-800 max-sm:dark:bg-slate-900'

// The session's other exercises under the open one, to jump between. Live: each one's number (or a
// tick once every set is done), its name, how far its sets have got, and a PR badge when it beats your
// best. Added afterwards: "2 · Incline dumbbell press" over its sets ("22 kg × 10, 10, 9").
export default function ExerciseList({ exercises, mode, openIndex, onOpen, addLabel, onAdd, children }: Props) {
  const { t } = useTranslation()
  const others = exercises.map((exercise, index) => ({ exercise, index })).filter(({ index }) => index !== openIndex)
  const placed = children !== undefined && children !== null
  if (others.length === 0 && addLabel === null && !placed) return null
  // With the open exercise in its place, the rows before it get a box of their own above it
  const before = placed ? others.filter(({ index }) => index < openIndex) : []
  const after = placed ? others.filter(({ index }) => index > openIndex) : others

  function row({ exercise, index }: { exercise: PendingExercise; index: number }) {
    const live = mode === 'live'
    const done = live && allSetsDone(exercise)
    const record = live && recordSetIndex(mode, exercise) !== -1
    return (
      <li key={exercise.exerciseId}>
        <button type="button" onClick={() => onOpen(index)} className={`flex min-h-14 w-full items-center gap-3 py-1.5 text-left ${rowTile}`}>
          {!live ? null : done ? (
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
          ) : (
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 text-xs font-semibold text-slate-500 dark:border-slate-600 dark:text-slate-400">
              {index + 1}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-slate-900 dark:text-white">
              {live ? exerciseName(exercise.exerciseId, exercise.name) : t('tracker.log.numberedName', { number: index + 1, name: exerciseName(exercise.exerciseId, exercise.name) })}
            </span>
            <span className="block truncate text-[13px] text-slate-500 dark:text-slate-400">
              {done && <span className="sr-only">{t('tracker.log.exerciseDone')} </span>}
              {live ? exerciseSummary(t, mode, exercise) : (describeSets(mode, exercise) ?? t('tracker.log.noSets'))}
            </span>
          </span>
          {record && (
            <span className={recordBadge}>
              <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
              <span className="sr-only">{t('tracker.log.record')}</span>
            </span>
          )}
          {!live && (
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
              <path d="m6 9 6 6 6-6" />
            </svg>
          )}
        </button>
      </li>
    )
  }

  const addRow = addLabel !== null && (
    <li>
      <button
        type="button"
        onClick={onAdd}
        className="flex min-h-13 w-full items-center gap-1 text-left text-sm font-semibold text-accent-700 hover:underline dark:text-accent-300"
      >
        <span aria-hidden="true">+</span>
        {addLabel}
      </button>
    </li>
  )

  if (!placed) {
    return (
      <section aria-label={t('tracker.log.otherExercises')} className="mt-3">
        <ul className={box}>
          {after.map(row)}
          {addRow}
        </ul>
      </section>
    )
  }
  return (
    <div className="mt-3 space-y-3">
      {before.length > 0 && <ul className={box}>{before.map(row)}</ul>}
      {children}
      {(after.length > 0 || addRow) && (
        <ul className={box}>
          {after.map(row)}
          {addRow}
        </ul>
      )}
    </div>
  )
}
