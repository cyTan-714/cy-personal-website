import { useTranslation } from 'react-i18next'
import { coverFocus, coverImage, isWorkoutCover } from '../../lib/workoutCovers'
import { formatDay, type WorkoutListItem } from '../../lib/tracker'

type Props = {
  workout: WorkoutListItem
  starting: boolean // this workout is being started
  disabled: boolean // a workout is being started, so the Start buttons wait
  onOpen: () => void
  onStart: () => void
}

// One workout on the Workouts page: a navy card with its cover picture on the right, its name and
// how often it's been done on the left, and a round Start button. Tapping the card opens its sheet
// (WorkoutSheet). The card is the same navy in light and dark, so the anatomy pictures, drawn on
// near-black, always sit on a dark ground.
export default function WorkoutCard({ workout, starting, disabled, onOpen, onStart }: Props) {
  const { t } = useTranslation()
  const cover = isWorkoutCover(workout.cover) ? workout.cover : null

  return (
    <li className="relative isolate h-38 overflow-hidden rounded-[22px] bg-blue-950 shadow-[0_14px_28px_-18px_rgba(22,36,86,0.9)]">
      {cover ? (
        // lighten drops the picture's near-black background into the navy; the mask fades its left
        // edge so the name stays easy to read
        <img
          src={coverImage(cover)}
          alt=""
          loading="lazy"
          decoding="async"
          className={`cover-tint pointer-events-none absolute inset-y-0 right-0 h-full w-[62%] object-cover mix-blend-lighten [mask-image:linear-gradient(90deg,transparent,black_40%)] ${coverFocus[cover]}`}
        />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="pointer-events-none absolute -right-4 top-1/2 size-40 -translate-y-1/2 -rotate-12 text-white/8">
          <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
        </svg>
      )}
      <button type="button" onClick={onOpen} className="absolute inset-0 flex flex-col justify-between rounded-[inherit] p-4 text-left">
        <span className="self-start rounded-full bg-white/12 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
          {workout.isStarter ? t('tracker.workouts.starter') : t('tracker.workouts.yours')}
        </span>
        <span className="block pr-16">
          <span className="font-display block text-[22px] leading-tight font-bold text-white [text-shadow:0_1px_10px_rgba(22,36,86,0.9)]">
            {workout.name}
          </span>
          <span className="mt-1 block text-[13px] text-slate-300">
            {t('tracker.workouts.exerciseCount', { count: workout.exerciseNames.length })}
            {' · '}
            {workout.lastDoneAt ? t('tracker.workouts.lastDone', { date: formatDay(workout.lastDoneAt) }) : t('tracker.workouts.notDoneYet')}
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-label={t('tracker.workouts.startLabel', { name: workout.name })}
        aria-busy={starting}
        disabled={disabled}
        onClick={onStart}
        className="absolute right-3.5 bottom-3.5 inline-flex size-12 items-center justify-center rounded-full bg-accent-400 text-slate-950 shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition hover:bg-accent-300 disabled:cursor-wait disabled:opacity-70"
      >
        {starting ? (
          <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
        ) : (
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
        )}
      </button>
    </li>
  )
}
