import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import SessionRow from '../components/tracker/SessionRow'
import { usePageMeta } from '../hooks/usePageMeta'
import { getSessions, localDay, type SessionListItem } from '../lib/tracker'

// The API sends this many sessions at a time
const PAGE_SIZE = 20

type Month = { key: string; label: string; sessions: SessionListItem[] }

// The sessions grouped by the month they were in, where you are, newest first: "December 2026"
function byMonth(sessions: SessionListItem[], language: string): Month[] {
  const format = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' })
  const months: Month[] = []
  for (const session of sessions) {
    const started = new Date(session.startedAt)
    const key = localDay(started).slice(0, 7)
    const month = months.at(-1)
    if (month && month.key === key) {
      month.sessions.push(session)
    } else {
      months.push({ key, label: format.format(started), sessions: [session] })
    }
  }
  return months
}

// Every session you've saved, gym and bouldering, newest first and grouped by month. Each one opens
// its page, where you can change who sees it, edit it or delete it.
export default function Sessions() {
  const { t, i18n } = useTranslation()
  usePageMeta({ title: t('tracker.sessions.title') })
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getSessions()
      .then((page) => {
        if (cancelled) return
        setSessions(page)
        setHasMore(page.length === PAGE_SIZE)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // The next 20, older than the last one shown
  async function loadMore(current: SessionListItem[]) {
    const last = current.at(-1)
    if (!last) return
    setLoadingMore(true)
    setError(null)
    try {
      const page = await getSessions(last.startedAt)
      setSessions([...current, ...page])
      setHasMore(page.length === PAGE_SIZE)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard">{t('nav.dashboard')}</BackLink>
      <PageHeader title={t('tracker.sessions.title')} intro={t('tracker.sessions.intro')}>
        <Link to="/dashboard/log" className={accentButton}>
          {t('tracker.logSession')}
        </Link>
      </PageHeader>

      {!sessions && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.sessions.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {sessions?.length === 0 && <p className="text-slate-500 dark:text-slate-400">{t('tracker.sessions.empty')}</p>}

      {sessions &&
        byMonth(sessions, i18n.language).map((month) => (
          <section key={month.key} aria-labelledby={`month-${month.key}`} className="max-w-2xl">
            <h2 id={`month-${month.key}`} className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
              {month.label}
            </h2>
            <ul className={`${tile} mt-2 divide-y divide-slate-200 px-5 dark:divide-slate-800`}>
              {month.sessions.map((session) => (
                <li key={session.id}>
                  <SessionRow session={session} />
                </li>
              ))}
            </ul>
          </section>
        ))}

      {error && (
        <p role="alert" className={formError}>
          {error}
        </p>
      )}

      {sessions && hasMore && (
        <button type="button" disabled={loadingMore} onClick={() => loadMore(sessions)} className={`${secondaryButton} disabled:cursor-wait disabled:opacity-60`}>
          {loadingMore ? t('tracker.sessions.loadingMore') : t('tracker.sessions.loadMore')}
        </button>
      )}
    </div>
  )
}
