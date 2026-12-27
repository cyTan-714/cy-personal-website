import { useEffect, useState } from 'react'
import { preload } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useLocation, useSearchParams } from 'react-router'
import { useAuth } from '../auth/authContext'
import CoachNoteButton from '../components/dashboard/CoachNoteButton'
import CommunityTile from '../components/dashboard/CommunityTile'
import AccentButton from '../components/dashboard/AccentButton'
import DashboardTiles from '../components/dashboard/DashboardTiles'
import NoWorkoutsCard from '../components/dashboard/NoWorkoutsCard'
import UpNextCard from '../components/dashboard/UpNextCard'
import WelcomeCard from '../components/dashboard/WelcomeCard'
import PhoneIsland from '../components/island/PhoneIsland'
import OfflineCard from '../components/OfflineCard'
import PipLoader from '../components/pip/PipLoader'
import RepCard from '../components/pip/RepCard'
import ResumeBar from '../components/tracker/ResumeBar'
import TrackerTour from '../components/tracker/TrackerTour'
import WhatsNew from '../components/tracker/WhatsNew'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { useIsDark } from '../hooks/useIsDark'
import { useIsPhone } from '../hooks/useIsPhone'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePendingSession } from '../hooks/usePendingSession'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { getFeed, type FeedItem } from '../lib/feed'
import { pictureUrl } from '../lib/island/map'
import { readJustSaved } from '../lib/island/moments'
import { squatMove } from '../lib/pip/squat'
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
import { hasNews } from '../lib/whatsNew'

// How many of the newest shared sessions the Community tile shows
const COMMUNITY_SHOWN = 3

// The Home tab: a welcome card for a new member, the workout that's up next (or a way to make one), then your week, streak, body weight, a year of activity,
// the grade pyramid, records and recent sessions, then the newest sessions from the Community. Your account, the visitor stats and the other
// tracker pages are under More; the Log tab starts anything else.
// Home waits for all of it (squatting Pip) and then shows everything at once, instead of filling in
// piece by piece. Only the numbers must load; workouts and Community just leave their part out if they fail.
// RequireAuth (in App.tsx) only lets a signed-in user in.
export default function Dashboard() {
  const { t } = useTranslation()
  const { auth } = useAuth()
  // A session still in progress on this device (not saved yet): the resume bar offers it instead of
  // Up next
  const pending = usePendingSession()
  // Your workouts, for Up next. If they don't load, Home still works, just without Up next.
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  const [workoutsDone, setWorkoutsDone] = useState(false)
  // The Community tile's sessions; null if they couldn't load (then the tile isn't there)
  const [community, setCommunity] = useState<FeedItem[] | null>(null)
  const [communityDone, setCommunityDone] = useState(false)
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
  // The tour was open on this visit, so What's new waits for the next one
  const [tourClosed, setTourClosed] = useState(false)
  // You closed What's new
  const [newsClosed, setNewsClosed] = useState(false)
  // ?tour=1 opens it again on purpose (Take the tour on More or the welcome card), for anyone
  const [searchParams, setSearchParams] = useSearchParams()
  const tourAsked = searchParams.get('tour') === '1'
  const justSaved = readJustSaved(useLocation().state)
  const online = useOnline()
  // Phones have Pip's Training Island at the top, instead of the greeting and Up next (Part 135)
  const phone = useIsPhone()
  const dark = useIsDark()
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
      .finally(() => {
        if (!cancelled) setWorkoutsDone(true)
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  useEffect(() => {
    let cancelled = false
    getFeed(undefined, COMMUNITY_SHOWN)
      .then((page) => {
        if (!cancelled) setCommunity(page.sessions)
      })
      .catch(() => {
        // Home doesn't wait on the Community or show an error for it: the tile is simply left out
        if (!cancelled) setCommunity(null)
      })
      .finally(() => {
        if (!cancelled) setCommunityDone(true)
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
    setTourClosed(true)
    // replace: Back after closing goes to where you were before, not into the tour again. Only the tour
    // leaves the address: the island's place stays.
    if (!tourAsked) return
    setSearchParams(
      (params) => {
        params.delete('tour')
        return params
      },
      { replace: true },
    )
  }

  function openTour() {
    setSearchParams({ tour: '1' })
  }

  // Everything has answered once. Coming back later loads it all again in the background, while the
  // old Home stays on screen; only a first load (or Try again) shows Pip.
  const ready = data !== null && workoutsDone && communityDone
  // On phones the island's card offers to continue a session. Until it's there, the resume bar does, so
  // you can go on while Home is still loading or can't load.
  const resumeBar = phone && pending && (!ready || !data) && <ResumeBar session={pending} />
  if (!ready && !loadError) {
    // The island's biggest picture downloads while you wait anyway
    if (phone) preload(pictureUrl('base', dark), { as: 'image', type: 'image/webp' })
    return (
      <>
        <meta name="robots" content="noindex" />
        {resumeBar}
        <PipLoader move={squatMove} title={t('tracker.dashboard.loadingTitle')}>
          <RepCard />
        </PipLoader>
      </>
    )
  }

  const dashboard = data?.dashboard ?? null
  const upNext = !pending && workouts ? upNextWorkout(workouts) : null
  const showWelcome = Boolean(data?.dashboard.showWelcome) && !welcomeClosed
  // One pop-up a visit: the tour (asked for, or a new member's first visit), then What's new, then the
  // coach's note. What's new also leaves you alone while a session is in progress.
  const tourShowing = tourAsked || Boolean(data && showWelcome && tourOpen)
  const newsShowing = Boolean(data && hasNews(data.dashboard.whatsNewSeenOn)) && !newsClosed && !tourShowing && !tourClosed && !pending
  const name = user.displayName ?? user.email
  const island = phone && data !== null
  // Pip has something to show on the island, or cheers for a session you just saved: the coach's note then waits
  // for the next visit too
  const celebrating = island && ((data.dashboard.island?.unseen.length ?? 0) > 0 || justSaved !== null)
  // The accent colour button sits at the end of the greeting (Part 93), with the coach's note's sparkle
  // just before it (Part 110)
  const buttons = (
    <>
      {data && <CoachNoteButton owner={user.isOwner} hold={tourShowing || newsShowing || celebrating} />}
      <AccentButton />
    </>
  )
  const welcome = data && showWelcome && (
    <WelcomeCard setUp={data.dashboard.setUp ?? false} weighedIn={data.weight.latest !== null} onClose={closeWelcome} onTour={openTour} />
  )

  // From 1024px (desk-home in index.css, Part 97) Home is a grid: the gym scene fixed in the middle with the
  // greeting, Up next and Recent sessions floating on its left and This week, Streak and Body weight on
  // its right, then the rest below. The desk-* names on the pieces say where each goes; below 1024px
  // they mean nothing and Home stays a column.
  return (
    <div className="desk-home space-y-8">
      <meta name="robots" content="noindex" />
      {/* The gym scene: a background picture set in index.css (desk-home), the day gym in light mode and
          the night gym in dark (Part 101). A CSS background only downloads when it's shown, so phones
          and smaller screens fetch neither, and each theme fetches only its own. It's decoration, so
          screen readers skip it. */}
      <div aria-hidden="true" className="desk-dio hidden" />
      {island ? (
        <PhoneIsland
          dashboard={data.dashboard}
          weight={data.weight}
          name={name}
          pending={pending}
          upNext={upNext}
          welcome={welcome}
          buttons={buttons}
        />
      ) : (
        <header className="desk-greet flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            {dashboard && (
              <p className="mb-3 text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
                {t('tracker.dashboard.weekEyebrow', {
                  week: dashboard.thisWeek.week,
                  weekday: formatDate(dashboard.today, { weekday: 'long' }),
                })}
              </p>
            )}
            <div className="flex items-start justify-between gap-4">
              <h1 className="min-w-0 text-4xl leading-tight font-semibold tracking-tight text-slate-900 md:text-5xl dark:text-white">
                {t('auth.dashboardTitle', { name })}
              </h1>
              <span className="mt-0.5 flex shrink-0 gap-2 md:mt-1.5">{buttons}</span>
            </div>
            <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
              {dashboard ? weekLine(t, dashboard, 'home') : t('auth.dashboardIntro')}
            </p>
          </div>
        </header>
      )}
      {resumeBar}

      {!island && welcome}
      {/* Asked for, it opens at once; Set up my week shows once Home knows you haven't set up */}
      {tourShowing && <TrackerTour setUp={data?.dashboard.setUp ?? true} onClose={closeTour} />}
      {newsShowing && <WhatsNew onClose={() => setNewsClosed(true)} />}
      {upNext && !island && (
        <div className="desk-up">
          <UpNextCard workout={upNext} />
        </div>
      )}
      {!pending && !island && workouts?.length === 0 && <NoWorkoutsCard />}

      {!data && loadError && !online && <OfflineCard onRetry={retry} />}
      {!data && loadError && online && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className={formError}>
            {loadError}
          </p>
          <button type="button" onClick={retry} className={secondaryButton}>
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}

      {data && <DashboardTiles dashboard={data.dashboard} weight={data.weight} signs={island} />}

      {/* The newest sessions everyone shared, with See all for the Community page */}
      {data && community && <CommunityTile items={community} className="desk-com" />}
    </div>
  )
}
