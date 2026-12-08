import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/authContext'
import PageHeader from '../components/PageHeader'
import { primaryButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import GradesTile from '../components/place/GradesTile'
import OtherBranches from '../components/place/OtherBranches'
import PlaceStats from '../components/place/PlaceStats'
import ReviewCard from '../components/place/ReviewCard'
import FeedCard from '../components/publicTracker/FeedCard'
import KudosButton from '../components/publicTracker/KudosButton'
import ViewerNote from '../components/publicTracker/ViewerNote'
import ReviewDialog from '../components/tracker/ReviewDialog'
import { usePageMeta } from '../hooks/usePageMeta'
import { ApiError } from '../lib/api'
import { getPlaceSessions, type KudosSummary, type PlaceSession, type PlaceSessions } from '../lib/publicTracker'
import { getGrading, getPlace, placeName, type GradeSystemInfo, type PlaceDetail as Place } from '../lib/tracker'
import NotFound from './NotFound'

// What the page shows once it has loaded: the place with its reviews, and the first page of the
// sessions shared there, with how many there are
type Page = {
  place: Place
  shared: PlaceSessions
}

const eyebrow = 'font-sans text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400'
const sectionTitle = 'font-display text-xl font-semibold text-slate-900 dark:text-white'
const crumbLink =
  'inline-flex min-h-8 items-center text-slate-600 underline decoration-slate-300 underline-offset-[3px] hover:text-slate-900 dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-white'

// A bouldering place's public page, such as /places/bump-jaya-one: how it's graded, its rating, the
// sessions people share there and its reviews. The key gives each place its own copy of the page, so
// following a link to another branch starts afresh instead of showing the last place while the next
// one loads.
export default function PlaceDetail() {
  const { slug = '' } = useParams()
  return <PlaceView key={slug} slug={slug} />
}

// Like the tracker page, the API decides which sessions each viewer gets (see SessionAccess.cs):
// visitors the summary and public ones, signed-in members the community ones too, all in full. A
// member can switch to the visitors' view, and write a review or change theirs.
function PlaceView({ slug }: { slug: string }) {
  const { t } = useTranslation()
  const { auth } = useAuth()
  // Whether a signed-in member asked to see the page the way visitors do
  const [asVisitor, setAsVisitor] = useState(false)
  const [page, setPage] = useState<Page | null>(null)
  // No place has this address: an old link or a typo
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Goes up with each Try again, which makes the effect below load the page again
  const [attempt, setAttempt] = useState(0)
  // Older sessions, added under the first page with "Show older sessions"
  const [older, setOlder] = useState<PlaceSession[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)
  // The grade systems with their estimates, for the grades table at the side
  const [grading, setGrading] = useState<GradeSystemInfo[]>([])
  const [reviewing, setReviewing] = useState(false)
  const [reviewsError, setReviewsError] = useState<string | null>(null)

  usePageMeta({
    title: page ? placeName(page.place) : missing ? t('notFound.title') : t('placePage.eyebrow'),
    description: page ? t('placePage.metaDescription', { name: placeName(page.place), area: page.place.area }) : undefined,
  })

  // The place and its sessions together, and again when you switch views or try again. On the free
  // server, the first request may have to wait for it to wake up.
  useEffect(() => {
    let cancelled = false
    Promise.all([getPlace(slug), getPlaceSessions(slug, asVisitor)])
      .then(([place, shared]) => {
        if (cancelled) return
        setPage({ place, shared })
        setOlder([])
        setHasMore(shared.hasMore)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setMissing(true)
        else setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [slug, asVisitor, attempt])

  // The grades table is extra, so if the grade systems don't load, the page simply goes without it
  useEffect(() => {
    let cancelled = false
    getGrading()
      .then((systems) => {
        if (!cancelled) setGrading(systems)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // Your own view or the visitors'. The page loads again for the new view.
  function switchView(next: boolean) {
    setPage(null)
    setMoreError(null)
    setReviewsError(null)
    setAsVisitor(next)
  }

  function retry() {
    setError(null)
    setAttempt((count) => count + 1)
  }

  const sessions = page ? [...page.shared.sessions, ...older] : []

  // A session's kudos changed (you tapped Kudos, or the API answered). It's in the first page or in the
  // older ones, so both are updated.
  function setKudos(sessionId: number, kudos: KudosSummary) {
    const update = (list: PlaceSession[]) =>
      list.map((item) => (item.session.id === sessionId ? { ...item, session: { ...item.session, kudosCount: kudos.count, gaveKudos: kudos.gave } } : item))
    setPage((current) => (current ? { ...current, shared: { ...current.shared, sessions: update(current.shared.sessions) } } : current))
    setOlder((current) => update(current))
  }

  // The next page, older than the last session shown
  async function loadOlder() {
    const last = sessions.at(-1)
    if (!last) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const next = await getPlaceSessions(slug, asVisitor, last.session)
      setOlder([...older, ...next.sessions])
      setHasMore(next.hasMore)
    } catch (err) {
      setMoreError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  // After you post, change or delete your review: the place again, so the reviews and the rating are right
  function reloadPlace() {
    setReviewsError(null)
    getPlace(slug)
      .then((place) => setPage((current) => (current ? { ...current, place } : current)))
      .catch((err: unknown) => setReviewsError(err instanceof Error ? err.message : String(err)))
  }

  if (missing) {
    return <NotFound />
  }

  if (!page) {
    return (
      <div className="space-y-8">
        <ViewerNote viewer={null} asVisitor={asVisitor} onSwitch={switchView} />
        {error ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className={formError}>
              {error}
            </p>
            <button type="button" onClick={retry} className={secondaryButton}>
              {t('tracker.dashboard.tryAgain')}
            </button>
          </div>
        ) : (
          <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
            <p>{t('placePage.loading')}</p>
            <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
          </div>
        )}
      </div>
    )
  }

  const { place, shared } = page
  // Reviewing is for signed-in members, and not while they're looking at the visitors' view
  const canReview = auth.status === 'signedIn' && !asVisitor
  // Members can give kudos on anyone's session but their own. The API says which are yours (isYours).
  // An API from before that doesn't, so then only sessions that are clearly someone else's get the
  // button: the owner's (unless you're the owner) or a member's with a handle other than yours.
  const user = auth.status === 'signedIn' ? auth.user : null
  const canGiveKudos = ({ author, isYours }: PlaceSession) => {
    if (shared.viewer !== 'member' || user === null) return false
    if (isYours !== undefined) return !isYours
    return author.isOwner ? !user.isOwner : !!author.handle && author.handle !== user.handle
  }
  const mine = place.reviews.find((review) => review.isMine) ?? null
  // Only grade systems with estimates (BUMP's dots) get the grades table
  const estimates = grading.find((system) => system.system === place.gradeSystem && system.estimatesSource !== null)
  const hasAside = estimates !== undefined || place.otherBranches.length > 0

  return (
    <div className="space-y-8">
      <div>
        <nav aria-label={t('placePage.breadcrumb')}>
          <ol className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-500 dark:text-slate-400">
            <li>
              <Link to="/tracker" className={crumbLink}>
                {t('nav.tracker')}
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                /
              </span>
              {t('placePage.places')}
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                /
              </span>
              <span aria-current="page" className="font-medium text-slate-900 dark:text-white">
                {placeName(place)}
              </span>
            </li>
          </ol>
        </nav>

        <div className="mt-5">
          <PageHeader
            eyebrow={<p className={eyebrow}>{t('placePage.eyebrow')}</p>}
            title={place.name}
            intro={
              <span className="flex items-center gap-2">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {[place.branch, place.area].filter(Boolean).join(', ')}
              </span>
            }
          >
            {(place.website || place.mapUrl) && (
              <div className="flex flex-wrap gap-2">
                {place.website && (
                  <a href={place.website} target="_blank" rel="noopener noreferrer" className={primaryButton}>
                    {t('tracker.places.website')}
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h6v6" />
                      <path d="M10 14 21 3" />
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    </svg>
                    <span className="sr-only"> {t('tracker.places.newTab')}</span>
                  </a>
                )}
                {place.mapUrl && (
                  <a href={place.mapUrl} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 11l19-9-9 19-2-8-8-2z" />
                    </svg>
                    {t('tracker.places.directions')}
                    <span className="sr-only"> {t('tracker.places.newTab')}</span>
                  </a>
                )}
              </div>
            )}
          </PageHeader>
        </div>
      </div>

      <ViewerNote viewer={shared.viewer} asVisitor={asVisitor} onSwitch={switchView} />

      <PlaceStats place={place} shared={shared} />

      {/* The sessions and reviews sit beside the side column on a wide screen, and the side column goes
          under them on a narrow one */}
      <div className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-10">
          <section aria-labelledby="place-sessions" className="flex flex-col gap-4">
            <h2 id="place-sessions" className={sectionTitle}>
              {t('placePage.sessionsShared')}
            </h2>
            {sessions.length === 0 && <p className="text-slate-500 dark:text-slate-400">{t('placePage.noSessions')}</p>}
            {sessions.map((item) => (
              <FeedCard
                key={item.session.id}
                session={item.session}
                viewer={shared.viewer}
                author={item.author}
                isYours={item.isYours}
                showPlace={false}
                footer={<KudosButton session={item.session} canGive={canGiveKudos(item)} onChange={setKudos} />}
              />
            ))}
            {moreError && (
              <p role="alert" className={formError}>
                {moreError}
              </p>
            )}
            {hasMore && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={loadOlder}
                className={`${secondaryButton} self-start disabled:cursor-wait disabled:opacity-60`}
              >
                {loadingMore ? t('publicTracker.loadingOlder') : t('publicTracker.showOlder')}
              </button>
            )}
          </section>

          <section aria-labelledby="place-reviews" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 id="place-reviews" className={sectionTitle}>
                {t('placePage.reviews')}
              </h2>
              {canReview && (
                <button type="button" onClick={() => setReviewing(true)} className={secondaryButton}>
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                    <path d="M12 2.8l2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 17.29l-5.68 2.98 1.09-6.32-4.6-4.48 6.35-.92z" />
                  </svg>
                  {mine ? t('placePage.editReview') : t('placePage.writeReview')}
                </button>
              )}
            </div>
            {reviewsError && (
              <p role="alert" className={formError}>
                {reviewsError}
              </p>
            )}
            {place.reviews.length === 0 && <p className="text-slate-500 dark:text-slate-400">{t('placePage.noReviews')}</p>}
            {place.reviews.map((review) => (
              <ReviewCard key={review.id} review={review} mine={review.isMine && !asVisitor} />
            ))}
          </section>
        </div>

        {/* 300px at least, a little wider than the tracker page's side column, so the grades table fits */}
        {hasAside && (
          <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
            {estimates && <GradesTile info={estimates} />}
            {place.otherBranches.length > 0 && <OtherBranches place={place} />}
          </aside>
        )}
      </div>

      {reviewing && (
        <ReviewDialog
          place={{ ...place, myStars: mine?.stars ?? null }}
          existing={mine ?? undefined}
          onSaved={() => {
            setReviewing(false)
            reloadPlace()
          }}
          onClose={() => setReviewing(false)}
        />
      )}
    </div>
  )
}
