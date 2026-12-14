import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { builtInName } from '../../lib/builtInNames'
import { coverFocus, coverImage, isWorkoutCover } from '../../lib/workoutCovers'
import { formatDay, type WorkoutListItem } from '../../lib/tracker'
import { accentButton, secondaryButton } from '../buttonStyles'
import Dialog from '../Dialog'

type Props = {
  workout: WorkoutListItem
  starting: boolean
  disabled: boolean
  onStart: () => void
  onClose: () => void
}

// A workout's sheet, opened by tapping its card: the cover, its exercises in order, and Edit and
// Start workout at the bottom. A sheet up from the bottom on phones, a window in the middle from sm up.
export default function WorkoutSheet({ workout, starting, disabled, onStart, onClose }: Props) {
  const { t } = useTranslation()
  const cover = isWorkoutCover(workout.cover) ? workout.cover : null

  return (
    <Dialog
      title={workout.name}
      onClose={onClose}
      sheet
      rise
      footer={
        <div className="flex gap-3">
          <Link to={`/dashboard/workouts/${workout.id}`} className={secondaryButton}>
            {t('tracker.workouts.edit')}
          </Link>
          <button type="button" onClick={onStart} disabled={disabled} className={`${accentButton} flex-1`}>
            {starting ? t('tracker.workouts.starting') : t('tracker.workouts.startWorkout')}
          </button>
        </div>
      }
    >
      {cover && (
        <div className="relative isolate h-36 overflow-hidden rounded-2xl bg-blue-950">
          <img src={coverImage(cover)} alt="" className={`absolute inset-0 size-full object-cover mix-blend-lighten ${coverFocus[cover]}`} />
        </div>
      )}
      <p className={`text-sm text-slate-500 dark:text-slate-400 ${cover ? 'mt-3' : ''}`}>
        {t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length })}
        {' · '}
        {workout.lastDoneAt ? t('tracker.workouts.lastDone', { date: formatDay(workout.lastDoneAt) }) : t('tracker.workouts.notDoneYet')}
      </p>
      <h3 className="mt-4 text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">{t('tracker.workouts.exercises')}</h3>
      <ol className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
        {workout.exerciseNames.map((name, index) => (
          <li key={`${index}-${name}`} className="flex items-center gap-3 py-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {index + 1}
            </span>
            <span className="text-slate-900 dark:text-white">{builtInName(name)}</span>
          </li>
        ))}
      </ol>
    </Dialog>
  )
}
