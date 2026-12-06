import { useTranslation } from 'react-i18next'
import { allSetsDone, exerciseSummary } from '../../lib/liveLog'
import { recordSetIndex, type PendingExercise, type PendingSession } from '../../lib/pendingSession'
import { recordBadge } from './trackerStyles'

type Props = {
  exercises: PendingExercise[]
  mode: PendingSession['mode']
  openIndex: number // the exercise that's open above the list, left out of it
  onOpen: (index: number) => void
  addLabel: string | null // the last row's text ("Add an exercise"), or null for no last row
  onAdd: () => void
}

// The session's other exercises under the open one, to jump between: each one's number (or a tick
// once every set is done), its name, a line about its sets, and a PR badge when it beats your best
export default function ExerciseList({ exercises, mode, openIndex, onOpen, addLabel, onAdd }: Props) {
  const { t } = useTranslation()
  const others = exercises.map((exercise, index) => ({ exercise, index })).filter(({ index }) => index !== openIndex)
  if (others.length === 0 && addLabel === null) return null

  return (
    <section aria-label={t('tracker.log.otherExercises')} className="mt-3">
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {others.map(({ exercise, index }) => {
          const done = mode === 'live' && allSetsDone(exercise)
          const record = recordSetIndex(mode, exercise) !== -1
          return (
            <li key={exercise.exerciseId}>
              <button type="button" onClick={() => onOpen(index)} className="flex min-h-14 w-full items-center gap-3 py-1.5 text-left">
                {done ? (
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
                  <span className="block font-medium text-slate-900 dark:text-white">{exercise.name}</span>
                  <span className="block truncate text-[13px] text-slate-500 dark:text-slate-400">
                    {done && <span className="sr-only">{t('tracker.log.exerciseDone')} </span>}
                    {exerciseSummary(t, mode, exercise)}
                  </span>
                </span>
                {record && (
                  <span className={recordBadge}>
                    <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
                    <span className="sr-only">{t('tracker.log.record')}</span>
                  </span>
                )}
              </button>
            </li>
          )
        })}
        {addLabel !== null && (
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
        )}
      </ul>
    </section>
  )
}
