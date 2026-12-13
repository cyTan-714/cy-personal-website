import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import BackLink from '../components/BackLink'
import OfflineCard from '../components/OfflineCard'
import PageHeader from '../components/PageHeader'
import { secondaryButton } from '../components/buttonStyles'
import FeedAuthor from '../components/community/FeedAuthor'
import KudosFrom from '../components/community/KudosFrom'
import { formError } from '../components/formStyles'
import FeedCard from '../components/publicTracker/FeedCard'
import KudosButton from '../components/publicTracker/KudosButton'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { getFeed, withKudos, type FeedItem } from '../lib/feed'
import type { KudosSummary } from '../lib/publicTracker'

// The Community page (/dashboard/feed): everyone's shared sessions, newest first, a page at a time,
// each with who it's by and a Kudos button. Your own say who gave them kudos instead. Only approved
// members get here (RequireAuth), and the API checks again.
export default function Feed() {
  const { t } = useTranslation()
  usePageMeta({ title: t('community.title') })
  // Every session shown so far: the first page, then the older ones "Show older sessions" added
  const [items, setItems] = useState<FeedItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Goes up with each Try again, which makes the effect below load the feed again
  const [attempt, setAttempt] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)
  const online = useOnline()

  useEffect(() => {
    let cancelled = false
    getFeed()
      .then((page) => {
        if (cancelled) return
        setItems(page.sessions)
        setHasMore(page.hasMore)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  function retry() {
    setError(null)
    setAttempt((count) => count + 1)
  }

  // Back after a while: the newest sessions again (older pages you opened go, as on a fresh visit)
  useRefreshOnReturn(() => {
    setMoreError(null)
    retry()
  })

  // The next page, older than the last session shown
  async function loadOlder() {
    const last = items?.at(-1)
    if (!last) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const page = await getFeed(last.session)
      setItems((shown) => [...(shown ?? []), ...page.sessions])
      setHasMore(page.hasMore)
    } catch (err) {
      setMoreError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  function setKudos(sessionId: number, kudos: KudosSummary) {
    setItems((shown) => (shown ? withKudos(shown, sessionId, kudos) : shown))
  }

  return (
    <div className="max-w-3xl space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard">{t('tracker.tabs.home')}</BackLink>
      <PageHeader title={t('community.title')} intro={t('community.intro')} />

      {!items && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('community.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}
      {error && !online && <OfflineCard onRetry={retry} />}
      {error && online && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className={formError}>
            {error}
          </p>
          <button type="button" onClick={retry} className={secondaryButton}>
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}

      {items?.length === 0 && (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <span aria-hidden="true" className="mx-auto flex size-13 items-center justify-center rounded-2xl bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </span>
          <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">{t('community.emptyTitle')}</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">{t('community.emptyText')}</p>
          <Link to="/dashboard/settings" className={`${secondaryButton} mt-5`}>
            {t('community.emptyLink')}
          </Link>
        </section>
      )}

      {items && items.length > 0 && (
        <section aria-label={t('community.title')} className="flex flex-col gap-4">
          {items.map(({ session, author, isYours, kudosFrom }) => (
            <FeedCard
              key={session.id}
              session={session}
              viewer="member"
              header={<FeedAuthor author={author} isYours={isYours} />}
              footer={isYours ? <KudosFrom givers={kudosFrom} /> : <KudosButton session={session} canGive onChange={setKudos} />}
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
      )}
    </div>
  )
}
