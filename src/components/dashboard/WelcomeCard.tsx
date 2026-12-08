import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

type Props = {
  setUp: boolean // the first-time setup was saved
  weighedIn: boolean // there's a weigh-in already
  onClose: () => void
  onTour: () => void // opens the first-time tour again
}

// The top of Home for a new member: what the tracker keeps private, and three first steps. It shows
// until you close it or save your first session (the API's showWelcome), so "Log your first session"
// is never ticked here: doing it is what hides the card.
export default function WelcomeCard({ setUp, weighedIn, onClose, onTour }: Props) {
  const { t } = useTranslation()
  return (
    <section
      aria-labelledby="welcome"
      className="relative max-w-2xl rounded-[20px] border border-accent-200 bg-accent-50 px-4 pt-3.5 pb-1.5 dark:border-accent-400/25 dark:bg-accent-400/10"
    >
      <button
        type="button"
        aria-label={t('tracker.welcome.close')}
        onClick={onClose}
        className="absolute top-1 right-1 inline-flex size-11 items-center justify-center rounded-xl text-accent-800 transition hover:bg-accent-100 dark:text-accent-300 dark:hover:bg-accent-400/15"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
      <h2 id="welcome" className="pr-10 font-display text-lg font-semibold text-slate-900 dark:text-white">
        {t('tracker.welcome.title')}
      </h2>
      <p className="mt-0.5 pr-10 text-[13px] leading-snug text-accent-800 dark:text-accent-300">
        {t('tracker.welcome.text')}{' '}
        {/* A small link-like button: the text above stays one short paragraph */}
        <button type="button" onClick={onTour} className="font-semibold underline underline-offset-2 hover:no-underline">
          {t('tracker.welcome.tour')}
        </button>
      </p>
      <ol className="mt-2">
        <Step number={1} done={setUp} to="/dashboard/setup" action={setUp ? t('tracker.welcome.change') : t('tracker.welcome.setUpAction')}>
          {t('tracker.welcome.setUp')} <span className="font-normal text-slate-600 dark:text-slate-400">· {t('tracker.welcome.setUpTime')}</span>
        </Step>
        <Step number={2} done={false} to="/dashboard/log" action={t('tracker.welcome.logAction')}>
          {t('tracker.welcome.firstSession')}
        </Step>
        <Step number={3} done={weighedIn} to="/dashboard/weight" action={t('tracker.welcome.weighInAction')}>
          {t('tracker.welcome.weighIn')} <span className="font-normal text-slate-600 dark:text-slate-400">· {t('tracker.welcome.ifYouLike')}</span>
        </Step>
      </ol>
    </section>
  )
}

type StepProps = {
  number: number
  done: boolean
  to: string
  action: string
  children: ReactNode
}

// One step: its number (or a tick once done), what it is, and a link to do it
function Step({ number, done, to, action, children }: StepProps) {
  const { t } = useTranslation()
  return (
    <li className="flex min-h-12 items-center gap-2.5 border-t border-accent-100 dark:border-accent-400/15">
      {done ? (
        <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-accent-300 text-xs font-bold text-accent-800 dark:border-accent-400/50 dark:text-accent-300"
        >
          {number}
        </span>
      )}
      <span className="min-w-0 flex-1 text-sm font-medium text-slate-900 dark:text-white">
        {children}
        {done && <span className="sr-only"> ({t('tracker.welcome.done')})</span>}
      </span>
      <Link to={to} className="inline-flex min-h-11 shrink-0 items-center px-1 text-sm font-semibold text-accent-700 hover:underline dark:text-accent-400">
        {action}
      </Link>
    </li>
  )
}
