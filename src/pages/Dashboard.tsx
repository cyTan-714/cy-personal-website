import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../auth/authContext'
import DashTile from '../components/dashboard/DashTile'
import DashboardTiles from '../components/dashboard/DashboardTiles'
import { accentButton, primaryButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { loadPending, resumePath } from '../lib/pendingSession'
import { formatDate, getDashboard, getWeight, type Dashboard as DashboardData, type WeightOverview } from '../lib/tracker'

const shortcut = 'inline-flex min-h-11 items-center text-accent-700 hover:underline dark:text-accent-400'

// The private page: your week, streak, body weight, a year of activity, the grade pyramid, records
// and recent sessions, then the visitor stats (for the site's owner only) and your account.
// RequireAuth (in App.tsx) only lets a signed-in user in.
export default function Dashboard() {
  const { t } = useTranslation()
  const { auth, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A session still in progress on this device (not saved yet), to carry on with
  const [pending] = useState(() => loadPending())
  // The dashboard's numbers, and the body-weight page's data for the small weight chart
  const [data, setData] = useState<{ dashboard: DashboardData; weight: WeightOverview } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Goes up with each Try again, which makes the effect below load everything again
  const [attempt, setAttempt] = useState(0)
  usePageMeta({ title: t('nav.dashboard') })

  // Both at once: on the free server, the first request may have to wait for it to wake up
  useEffect(() => {
    let cancelled = false
    Promise.all([getDashboard(), getWeight()])
      .then(([dashboard, weight]) => {
        if (!cancelled) setData({ dashboard, weight })
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  // RequireAuth already checked this, but TypeScript can't know that, so check
  // again. After this line TypeScript knows auth.user exists.
  if (auth.status !== 'signedIn') {
    return null
  }
  const { user } = auth

  async function handleSignOut() {
    setError(null)
    setSigningOut(true)
    try {
      await signOut() // when it works, the site reloads on the homepage
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSigningOut(false)
    }
  }

  function retry() {
    setLoadError(null)
    setAttempt((count) => count + 1)
  }

  const dashboard = data?.dashboard ?? null

  // "3 sessions this week. 1 more by Sunday and your streak reaches 7 weeks."
  function weekLine(numbers: DashboardData) {
    const { thisWeek, streak } = numbers
    const sessions = t('tracker.dashboard.sessionsThisWeek', { count: thisWeek.sessions })
    if (streak.includesThisWeek) return `${sessions} ${t('tracker.dashboard.targetReached', { count: streak.weeks })}`
    const remaining = thisWeek.target - thisWeek.sessions
    const next =
      streak.weeks > 0
        ? t('tracker.dashboard.toGo', { remaining, count: streak.weeks + 1 })
        : t('tracker.dashboard.toStart', { remaining })
    return `${sessions} ${next}`
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          {dashboard && (
            <p className="mb-3 text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
              {t('tracker.dashboard.weekEyebrow', {
                week: dashboard.thisWeek.week,
                weekday: formatDate(dashboard.today, { weekday: 'long' }),
              })}
            </p>
          )}
          <h1 className="text-4xl leading-tight font-semibold tracking-tight text-slate-900 md:text-5xl dark:text-white">
            {t('auth.dashboardTitle', { name: user.displayName ?? user.email })}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            {dashboard ? weekLine(dashboard) : t('auth.dashboardIntro')}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to={pending ? resumePath(pending) : '/dashboard/log'} className={accentButton}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            {pending ? t('tracker.continueSession') : t('tracker.logSession')}
          </Link>
          <Link to="/dashboard/weight" className={secondaryButton}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="5" r="3" />
              <path d="M6.5 8a2 2 0 0 0-1.9 1.5L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.9-2.5L19.4 9.5A2 2 0 0 0 17.5 8Z" />
            </svg>
            {t('tracker.dashboard.logWeight')}
          </Link>
        </div>
      </header>

      {pending && (
        <p className="max-w-2xl rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
          {t('tracker.continueSummary', { title: pending.title })}
        </p>
      )}

      <nav aria-label={t('tracker.dashboard.shortcuts')} className="-mt-4 flex flex-wrap gap-x-6 text-sm font-medium">
        <Link to="/dashboard/sessions" className={shortcut}>
          {t('tracker.openSessions')}
        </Link>
        <Link to="/dashboard/workouts" className={shortcut}>
          {t('tracker.openWorkouts')}
        </Link>
        <Link to="/dashboard/places" className={shortcut}>
          {t('tracker.openPlaces')}
        </Link>
        <Link to="/dashboard/settings" className={shortcut}>
          {t('tracker.openSettings')}
        </Link>
      </nav>

      {!data && !loadError && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.dashboard.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}
      {!data && loadError && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className={formError}>
            {loadError}
          </p>
          <button type="button" onClick={retry} className={secondaryButton}>
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}

      {data && <DashboardTiles dashboard={data.dashboard} weight={data.weight} />}

      <div className="flex flex-wrap gap-4">
        {/* Only the owner sees the visitor stats; the API answers 403 to anyone else */}
        {user.isOwner && (
          <DashTile title={t('stats.title')} className="flex-[1_1_260px]">
            <p className="text-sm leading-relaxed">{t('auth.statsSummary')}</p>
            <div className="mt-auto pt-4">
              <Link to="/dashboard/stats" className={primaryButton}>
                {t('auth.openStats')}
              </Link>
            </div>
          </DashTile>
        )}
        <section className="flex min-w-0 flex-[1.4_1_320px] flex-col gap-2 rounded-2xl bg-slate-100 p-6 dark:bg-slate-900/60">
          <h2 className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
            {t('tracker.dashboard.comingTitle')}
          </h2>
          <p className="mt-1 font-medium text-slate-900 dark:text-white">{t('tracker.dashboard.comingName')}</p>
          <p className="text-sm leading-relaxed">{t('tracker.dashboard.comingText')}</p>
        </section>
        <DashTile title={t('auth.account')} className="flex-[1_1_220px]">
          <dl className="space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-x-4">
              <dt className="font-medium text-slate-900 dark:text-white">{t('auth.email')}</dt>
              <dd className="break-all">{user.email}</dd>
            </div>
            {user.displayName && (
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt className="font-medium text-slate-900 dark:text-white">{t('auth.name')}</dt>
                <dd>{user.displayName}</dd>
              </div>
            )}
          </dl>
          <div className="mt-auto pt-4">
            <button type="button" onClick={handleSignOut} disabled={signingOut} className={`${secondaryButton} disabled:cursor-wait disabled:opacity-60`}>
              {signingOut ? t('auth.signingOut') : t('auth.signOut')}
            </button>
          </div>
          {error && (
            <p role="alert" className={`mt-3 ${formError}`}>
              {error}
            </p>
          )}
        </DashTile>
      </div>
    </div>
  )
}
