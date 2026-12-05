import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { secondaryButton } from '../components/buttonStyles'
import ActivityTile from '../components/dashboard/ActivityTile'
import PyramidTile from '../components/dashboard/PyramidTile'
import { formError } from '../components/formStyles'
import FeedCard from '../components/publicTracker/FeedCard'
import RecordsTile from '../components/publicTracker/RecordsTile'
import StatTiles from '../components/publicTracker/StatTiles'
import { usePageMeta } from '../hooks/usePageMeta'
import { ApiError } from '../lib/api'
import { getOlderSessions, getPublicTracker, type PublicSession, type PublicTracker } from '../lib/publicTracker'

const note = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-slate-100 px-4 py-3 text-sm dark:bg-slate-900/60'
const noteButton = 'inline-flex min-h-11 items-center font-medium text-accent-700 hover:underline dark:text-accent-400'

// The public tracker page: the site owner's training log, for anyone to see. Each viewer gets the
// sessions they may see (the API decides, see SessionAccess.cs): visitors the summary and public ones,
// signed-in members the community ones too, all in full. A member can switch to the visitors' view
// to check what's public.
export default function Tracker() {
  const { t } = useTranslation()
  usePageMeta({ title: t('publicTracker.title'), description: t('publicTracker.metaDescription') })
  // Whether a signed-in member asked to see the page the way visitors do
  const [asVisitor, setAsVisitor] = useState(false)
  const [page, setPage] = useState<PublicTracker | null>(null)
  // The API answers 404 until the site's owner is set (Site:OwnerEmail)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Goes up with each Try again, which makes the effect below load the page again
  const [attempt, setAttempt] = useState(0)
  // Older sessions, added under the first page with "Show older sessions"
  const [older, setOlder] = useState<PublicSession[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)

  // The page, and again when you switch views or try again. On the free server, the first request
  // may have to wait for it to wake up.
  useEffect(() => {
    let cancelled = false
    getPublicTracker(asVisitor)
      .then((result) => {
        if (cancelled) return
        setPage(result)
        setOlder([])
        setHasMore(result.feed.hasMore)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setMissing(true)
        else setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [asVisitor, attempt])

  // Your own view or the visitors'. The page loads again for the new view.
  function switchView(next: boolean) {
    setPage(null)
    setMoreError(null)
    setAsVisitor(next)
  }

  function retry() {
    setError(null)
    setAttempt((count) => count + 1)
  }

  const sessions = page ? [...page.feed.sessions, ...older] : []

  // The next page, older than the last session shown
  async function loadOlder() {
    const last = sessions.at(-1)
    if (!last) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const feed = await getOlderSessions(last, asVisitor)
      setOlder([...older, ...feed.sessions])
      setHasMore(feed.hasMore)
    } catch (err) {
      setMoreError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={
          <p className="font-sans text-xs font-semibold tracking-[0.08em] text-accent-700 uppercase dark:text-accent-400">
            {t('publicTracker.eyebrow')}
          </p>
        }
        title={t('publicTracker.title')}
        intro={t('publicTracker.intro')}
      />

      {/* Signed in, you see more than visitors do, so the page says so and lets you check their view */}
      {asVisitor ? (
        <div className={note}>
          <p>{t('publicTracker.visitorNote')}</p>
          <button type="button" onClick={() => switchView(false)} className={noteButton}>
            {t('publicTracker.seeAsMember')}
          </button>
        </div>
      ) : (
        page?.viewer === 'member' && (
          <div className={note}>
            <p>{t('publicTracker.memberNote')}</p>
            <button type="button" onClick={() => switchView(true)} className={noteButton}>
              {t('publicTracker.seeAsVisitor')}
            </button>
          </div>
        )
      )}

      {!page && !missing && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('publicTracker.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}
      {missing && <p className="text-slate-500 dark:text-slate-400">{t('publicTracker.missing')}</p>}
      {error && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className={formError}>
            {error}
          </p>
          <button type="button" onClick={retry} className={secondaryButton}>
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}

      {page && (
        <>
          <StatTiles page={page} />
          <ActivityTile
            activity={page.activity}
            today={page.today}
            aside={<p className="text-sm text-slate-500 dark:text-slate-400">{t('publicTracker.activityAside')}</p>}
          />

          {/* The feed and the side column sit side by side on a wide screen, and the side column
              goes under the feed on a narrow one */}
          <div className="flex flex-wrap items-start gap-8">
            <section aria-labelledby="feed-title" className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
              <h2 id="feed-title" className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                {t('publicTracker.recentSessions')}
              </h2>
              {sessions.length === 0 && <p className="text-slate-500 dark:text-slate-400">{t('publicTracker.noSessions')}</p>}
              {sessions.map((session) => (
                <FeedCard key={session.id} session={session} viewer={page.viewer} />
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

            <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
              <RecordsTile lifts={page.lifts} hardestSend={page.hardestSend} />
              <PyramidTile pyramid={page.pyramid} emptyText={t('publicTracker.noPyramid')} />
              <section className="rounded-2xl bg-slate-100 p-6 dark:bg-slate-900/60">
                <SectionHeading>{t('publicTracker.aboutTitle')}</SectionHeading>
                <p className="mt-3 text-sm leading-relaxed">{t('publicTracker.aboutText')}</p>
                <Link
                  to="/projects/exercise-tracker"
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400"
                >
                  {t('publicTracker.howBuilt')}
                </Link>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
