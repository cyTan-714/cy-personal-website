import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { secondaryButton } from '../buttonStyles'

// Up next when you have no workouts (none made yet, or you deleted them all): Home says so and
// offers to make one, rather than guessing what you'll do
export default function NoWorkoutsCard() {
  const { t } = useTranslation()
  return (
    <section
      aria-labelledby="up-next"
      className="desk-none desk-slab flex max-w-2xl items-center gap-3 rounded-[20px] border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="up-next" className="font-sans text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400">
          {t('tracker.start.upNext')}
        </h2>
        <p className="leading-snug font-semibold text-slate-900 dark:text-white">{t('tracker.dashboard.noWorkouts')}</p>
        {/* Snug lines, so on a phone the two halves of this line read as one sentence, not two */}
        <p className="mt-0.5 text-[13px] leading-snug text-slate-500 dark:text-slate-400">{t('tracker.dashboard.noWorkoutsLine')}</p>
      </div>
      <Link to="/dashboard/workouts/new" className={`${secondaryButton} shrink-0`}>
        {t('tracker.dashboard.makeWorkout')}
      </Link>
    </section>
  )
}
