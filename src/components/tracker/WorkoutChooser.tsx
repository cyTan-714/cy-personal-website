import { useTranslation } from 'react-i18next'
import { formatDay, type WorkoutListItem } from '../../lib/tracker'
import Dialog from '../Dialog'
import { formError } from '../formStyles'

type Props = {
  mode: 'live' | 'past'
  workouts: WorkoutListItem[]
  startingId: number | null // the workout being started, while last time's sets load
  error: string | null // why starting didn't work, shown here because the dialog covers the page
  onPick: (workout: WorkoutListItem) => void
  onClose: () => void
}

// Asks which workout to log: to start now, or to add a session you've already done
export default function WorkoutChooser({ mode, workouts, startingId, error, onPick, onClose }: Props) {
  const { t } = useTranslation()

  return (
    <Dialog title={mode === 'live' ? t('tracker.log.chooseLive') : t('tracker.log.choosePast')} onClose={onClose}>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {mode === 'live' ? t('tracker.log.chooseLiveHint') : t('tracker.log.choosePastHint')}
      </p>
      {error && (
        <p role="alert" className={`mt-3 ${formError}`}>
          {error}
        </p>
      )}
      <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
        {workouts.map((workout) => (
          <li key={workout.id}>
            <button
              type="button"
              disabled={startingId !== null}
              onClick={() => onPick(workout)}
              className="flex min-h-14 w-full items-center gap-3 py-2 text-left disabled:cursor-wait"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-slate-900 dark:text-white">{workout.name}</span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">
                  {startingId === workout.id
                    ? t('tracker.log.starting')
                    : `${t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length })} · ${
                        workout.lastDoneAt
                          ? t('tracker.workouts.lastDone', { date: formatDay(workout.lastDoneAt) })
                          : t('tracker.workouts.notDoneYet')
                      }`}
                </span>
              </span>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
