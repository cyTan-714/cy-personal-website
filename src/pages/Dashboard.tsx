import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useAuth } from '../auth/authContext'
import CommunityTile from '../components/dashboard/CommunityTile'
import DashboardTiles from '../components/dashboard/DashboardTiles'
import NoWorkoutsCard from '../components/dashboard/NoWorkoutsCard'
import UpNextCard from '../components/dashboard/UpNextCard'
import WelcomeCard from '../components/dashboard/WelcomeCard'
import TrackerTour from '../components/tracker/TrackerTour'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePendingSession } from '../hooks/usePendingSession'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import {
  dismissWelcome,
  formatDate,
  getDashboard,
  getWeight,
  getWorkouts,
  type Dashboard as DashboardData,
  type WeightOverview,
  type WorkoutListItem,
} from '../lib/tracker'
import { markTourSeen, tourSeen } from '../lib/tour'
import { upNextWorkout } from '../lib/upNext'
import { weekLine } from '../lib/weekLine'

// The Home tab: a welcome card for a new member, the workout that's up next (or a way to make one), then your week, streak, body weight, a year of activity,
// the grade pyramid, records and recent sessions, then the newest sessions from the Community. Your account, the visitor stats and the other
// tracker pages are under More; the Log tab starts anything else.
// RequireAuth (in App.tsx) only lets a signed-in user in.
export default function Dashboard() {
  const { t } = useTranslation()
  const { auth } = useAuth()
  // A session still in progress on this device (not saved yet): the resume bar offers it instead of
  // Up next
  const pending = usePendingSession()
  // Your workouts, for Up next. They load on their own, so Home still works if they don't.
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  // The dashboard's numbers, and the body-weight page's data for the small weight chart
  const [data, setData] = useState<{ dashboard: DashboardData; weight: WeightOverview } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // Goes up with each Try again, which makes the effect below load everything again
  const [attempt, setAttempt] = useState(0)
  // You closed the welcome card on this visit, so it goes at once, before the API has heard
  const [welcomeClosed, setWelcomeClosed] = useState(false)
  // The first-time tour, until this browser has seen it. It only opens alongside the welcome card, so
  // it never shows to someone who has logged a session or closed the welcome.
  const [tourOpen, setTourOpen] = useState(() => !tourSeen())
  // ?tour=1 opens it again on purpose (Take the tour on More or the welcome card), for anyone
  const [searchParams, setSearchParams] = useSearchParams()
  const tourAsked = searchParams.get('tour') === '1'
  usePageMeta({ title: t('nav.dashboard') })
  // Back after a while (the installed app keeps Home paused in memory): load everything again. The old
  // numbers stay on screen until the new ones arrive.
  useRefreshOnReturn(() => {
    setLoadError(null)
    setAttempt((count) => count + 1)
  })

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

  useEffect(() => {
    let cancelled = false
    getWorkouts()
      .then((list) => {
        if (!cancelled) setWorkouts(list)
      })
      .catch(() => {
        // Without them Home just has no Up next; the start sheet says what went wrong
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

  function retry() {
    setLoadError(null)
    setAttempt((count) => count + 1)
  }

  // Closing it is saved on the server, so it stays closed on your other devices too. If that fails,
  // it's only back on your next visit, so there's nothing to show here.
  function closeWelcome() {
    setWelcomeClosed(true)
    dismissWelcome().catch(() => {})
  }

  function closeTour() {
    markTourSeen()
    setTourOpen(false)
    // replace: Back after closing goes to where you were before, not into the tour again
    if (tourAsked) setSearchParams({}, { replace: true })
  }

  function openTour() {
    setSearchParams({ tour: '1' })
  }

  const dashboard = data?.dashboard ?? null
  const upNext = !pending && workouts ? upNextWorkout(workouts) : null
  const showWelcome = Boolean(data?.dashboard.showWelcome) && !welcomeClosed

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
            {dashboard ? weekLine(t, dashboard, 'home') : t('auth.dashboardIntro')}
          </p>
        </div>
      </header>

      {data && showWelcome && (
        <WelcomeCard setUp={data.dashboard.setUp ?? false} weighedIn={data.weight.latest !== null} onClose={closeWelcome} onTour={openTour} />
      )}
      {/* Asked for, it opens at once; Set up my week shows once Home knows you haven't set up */}
      {(tourAsked || (data && showWelcome && tourOpen)) && <TrackerTour setUp={data?.dashboard.setUp ?? true} onClose={closeTour} />}
      {upNext && <UpNextCard workout={upNext} />}
      {!pending && workouts?.length === 0 && <NoWorkoutsCard />}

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

      {/* The newest sessions everyone shared, with See all for the Community page */}
      <CommunityTile />

      <section className="flex max-w-2xl min-w-0 flex-col gap-2 rounded-2xl bg-slate-100 p-6 dark:bg-slate-900/60">
        <h2 className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
          {t('tracker.dashboard.comingTitle')}
        </h2>
        <p className="mt-1 font-medium text-slate-900 dark:text-white">{t('tracker.dashboard.comingName')}</p>
        <p className="text-sm leading-relaxed">{t('tracker.dashboard.comingText')}</p>
      </section>
    </div>
  )
}
