import { useEffect, useState } from 'react'
import { preload } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useLocation, useSearchParams } from 'react-router'
import { useAuth } from '../auth/authContext'
import CoachNoteButton from '../components/dashboard/CoachNoteButton'
import CommunityTile from '../components/dashboard/CommunityTile'
import AccentButton from '../components/dashboard/AccentButton'
import DashboardTiles from '../components/dashboard/DashboardTiles'
import WelcomeCard from '../components/dashboard/WelcomeCard'
import GardenStall from '../components/island/GardenStall'
import GardenTabs from '../components/island/GardenTabs'
import IslandColumn from '../components/island/IslandColumn'
import IslandDesk from '../components/island/IslandDesk'
import OfflineCard from '../components/OfflineCard'
import PipLoader from '../components/pip/PipLoader'
import RepCard from '../components/pip/RepCard'
import ResumeBar from '../components/tracker/ResumeBar'
import TrackerTour from '../components/tracker/TrackerTour'
import WhatsNew from '../components/tracker/WhatsNew'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { useIsDark } from '../hooks/useIsDark'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePendingSession } from '../hooks/usePendingSession'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { useScreen } from '../hooks/useScreen'
import { getFeed, type FeedItem } from '../lib/feed'
import { pictureUrl } from '../lib/island/map'
import { readJustSaved } from '../lib/island/moments'
import { squatMove } from '../lib/pip/squat'
import {
  dismissWelcome,
  getDashboard,
  getWeight,
  getWorkouts,
  type Dashboard as DashboardData,
  type WeightOverview,
  type WorkoutListItem,
} from '../lib/tracker'
import { markTourSeen, tourSeen } from '../lib/tour'
import { upNextWorkout } from '../lib/upNext'
import { hasNews } from '../lib/whatsNew'

// How many of the newest shared sessions Home shows
const COMMUNITY_SHOWN = 3

// The Home tab: Pip's Training Island with what's up next and your week, streak, body weight and recent sessions on
// its signs (Parts 135 to 139), then a year of activity, the grade pyramid and records, and the newest sessions from
// the Community: in tiles on tablets, and in Pip's garden on computers (Part 141) and phones (Part 142). Your account, the visitor stats and the other tracker pages are under More; the Log tab starts anything else.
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
  // The newest shared sessions; null if they couldn't load (then the tile isn't there, and the garden says so)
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
  const screen = useScreen()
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
  // The island's card offers to continue a session. Until it's there, the resume bar does, so
  // you can go on while Home is still loading or can't load.
  const resumeBar = pending && !(ready && data) && <ResumeBar session={pending} />
  if (!ready && !loadError) {
    // The island's biggest picture downloads while you wait anyway
    preload(pictureUrl('base', dark), { as: 'image', type: 'image/webp' })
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

  const upNext = !pending && workouts ? upNextWorkout(workouts) : null
  const showWelcome = Boolean(data?.dashboard.showWelcome) && !welcomeClosed
  // One pop-up a visit: the tour (asked for, or a new member's first visit), then What's new, then the
  // coach's note. What's new also leaves you alone while a session is in progress.
  const tourShowing = tourAsked || Boolean(data && showWelcome && tourOpen)
  const newsShowing = Boolean(data && hasNews(data.dashboard.whatsNewSeenOn)) && !newsClosed && !tourShowing && !tourClosed && !pending
  const name = user.displayName ?? user.email
  // Pip has something to show on the island, or cheers for a session you just saved: the coach's note then waits
  // for the next visit too
  const celebrating = data !== null && ((data.dashboard.island?.unseen.length ?? 0) > 0 || justSaved !== null)
  // The accent colour button (Part 93), with the coach's note's sparkle just before it (Part 110): in the menu bar on
  // computers, over the island on tablets and under the signs on phones
  const buttons = (
    <>
      {data && <CoachNoteButton owner={user.isOwner} hold={tourShowing || newsShowing || celebrating} />}
      <AccentButton />
    </>
  )
  const welcome = data && showWelcome && (
    <WelcomeCard setUp={data.dashboard.setUp ?? false} weighedIn={data.weight.latest !== null} onClose={closeWelcome} onTour={openTour} />
  )

  const island = data && { dashboard: data.dashboard, weight: data.weight, name, pending, upNext, buttons }

  // From 1024px (desk-home in index.css) Home is the island over the whole width, then Pip's garden stall. Below that
  // it stays a column.
  return (
    <div className={`space-y-8 ${data ? 'desk-home' : ''}`}>
      <meta name="robots" content="noindex" />
      {island ? (
        screen === 'desk' ? (
          <>
            <IslandDesk {...island} />
            {welcome}
            <GardenStall dashboard={island.dashboard} community={community} />
          </>
        ) : (
          <IslandColumn {...island} tablet={screen === 'tablet'} welcome={welcome} />
        )
      ) : (
        <header className="max-w-2xl">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 text-4xl leading-tight font-semibold tracking-tight text-slate-900 md:text-5xl dark:text-white">
              {t('auth.dashboardTitle', { name })}
            </h1>
            <span className="mt-0.5 flex shrink-0 gap-2 md:mt-1.5">{buttons}</span>
          </div>
          <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{t('auth.dashboardIntro')}</p>
        </header>
      )}
      {resumeBar}

      {/* Asked for, it opens at once; Set up my week shows once Home knows you haven't set up */}
      {tourShowing && <TrackerTour setUp={data?.dashboard.setUp ?? true} onClose={closeTour} />}
      {newsShowing && <WhatsNew onClose={() => setNewsClosed(true)} />}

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

      {/* A year of activity, the grade pyramid, records and the newest sessions everyone shared: on phones in Pip's
          garden, one board at a time, and on tablets in tiles. Computers have them all on Pip's garden stall. */}
      {data && screen === 'phone' && <GardenTabs dashboard={data.dashboard} community={community} />}
      {data && screen === 'tablet' && (
        <>
          <DashboardTiles dashboard={data.dashboard} />
          {community && <CommunityTile items={community} />}
        </>
      )}
    </div>
  )
}
