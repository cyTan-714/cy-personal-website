import { useTranslation } from 'react-i18next'
import { useStartSession } from '../../hooks/useStartSession'
import type { WorkoutListItem } from '../../lib/tracker'
import { workoutLine } from '../../lib/upNext'
import { accentButton } from '../buttonStyles'
import { formError } from '../formStyles'
import CoverArt from '../tracker/CoverArt'
import { isWorkoutCover } from '../../lib/workoutCovers'

type Props = {
  workout: WorkoutListItem // the one you did longest ago (upNextWorkout)
}

// The top of Home: the workout that's up next, with Start, which begins it now with last time's sets
export default function UpNextCard({ workout }: Props) {
  const { t } = useTranslation()
  const { start, startingId, error } = useStartSession()
  const starting = startingId !== null
  const hasCover = isWorkoutCover(workout.cover)

  return (
    <div className="max-w-2xl">
      <section
        aria-labelledby="up-next"
        className="phone-slab desk-slab flex items-center gap-3 rounded-[20px] border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
      >
        {/* On phones (dark and light) a workout with a cover shows it instead of the dumbbell (Part 93) */}
        {hasCover && <CoverArt cover={workout.cover} className="desk-cover hidden size-20 shrink-0 rounded-[18px] max-sm:block" />}
        <span
          aria-hidden="true"
          className={`flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400 ${hasCover ? 'desk-cover-icon max-sm:hidden' : ''}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400">{t('tracker.start.upNext')}</p>
          <p id="up-next" className="truncate text-lg leading-snug font-semibold text-slate-900 dark:text-white">
            {workout.name}
          </p>
          <p className="text-[13px] text-slate-500 dark:text-slate-400">{starting ? t('tracker.log.starting') : workoutLine(t, workout)}</p>
        </div>
        <button
          type="button"
          disabled={starting}
          onClick={() => start('live', workout)}
          aria-label={t('tracker.workouts.startLabel', { name: workout.name })}
          className={`${accentButton} shrink-0`}
        >
          {t('tracker.workouts.start')}
        </button>
      </section>
      {error && (
        <p role="alert" className={`mt-2 ${formError}`}>
          {error}
        </p>
      )}
    </div>
  )
}
