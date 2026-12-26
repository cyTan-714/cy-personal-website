import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import OfflineCard from '../components/OfflineCard'
import PhoneCard from '../components/pip/PhoneCard'
import PipLoader from '../components/pip/PipLoader'
import PageHeader from '../components/PageHeader'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import NoSessionsCard from '../components/tracker/NoSessionsCard'
import SessionRow from '../components/tracker/SessionRow'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { phoneMove } from '../lib/pip/phone'
import { SPORTS } from '../lib/activities'
import { SESSION_TYPES, getSessionKinds, getSessions, localDay, type SessionKind, type SessionListItem } from '../lib/tracker'

// The API sends this many sessions at a time
const PAGE_SIZE = 20

type Filter = 'all' | SessionKind

// ?type=gym, ?type=badminton and so on in the address; anything else shows every session
function readFilter(value: string | null): Filter {
  const types = SESSION_TYPES.filter((type) => type !== 'activity')
  return [...types, ...SPORTS].find((kind) => kind === value) ?? 'all'
}

// The kinds you've logged, for the filter. If they don't load, the first four kinds are offered.
const FALLBACK: SessionKind[] = ['gym', 'bouldering', 'run', 'hike']

function useKinds() {
  const [kinds, setKinds] = useState<SessionKind[]>([])
  const [round, setRound] = useState(0)
  useRefreshOnReturn(() => setRound((count) => count + 1))

  useEffect(() => {
    let cancelled = false
    getSessionKinds()
      .then((logged) => {
        if (!cancelled) setKinds(logged)
      })
      .catch(() => {
        if (!cancelled) setKinds((current) => (current.length > 0 ? current : FALLBACK))
      })
    return () => {
      cancelled = true
    }
  }, [round])

  return kinds
}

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

// The History tab: every session you've saved, of every kind, newest first and grouped by month,
// with All and the kinds you've logged to narrow it down, the most logged first. Each one opens its page,
// where you can change who sees it, edit it or delete it. The filter lives in the address (like a query string in Laravel),
// so Back and a shared link keep it.
export default function Sessions() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.sessions.title') })
  const [params, setParams] = useSearchParams()
  const filter = readFilter(params.get('type'))
  const kinds = useKinds()
  // The chosen one always has its button, even from a link to a kind you haven't logged
  const filters: Filter[] = ['all', ...kinds, ...(filter === 'all' || kinds.includes(filter) ? [] : [filter])]

  // replace: switching the filter doesn't add a step to Back
  function choose(next: Filter) {
    setParams(next === 'all' ? {} : { type: next }, { replace: true })
  }

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <PageHeader title={t('tracker.sessions.title')} intro={t('tracker.sessions.intro')} />

      {/* One row that scrolls sideways on a narrow phone, rather than wrapping onto a second line */}
      {/* On phones (dark and light) the row is pressed into the page, and the chosen kind glows */}
      <div
        role="group"
        aria-label={t('tracker.sessions.show')}
        className="phone-inset -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0 max-sm:mx-0 max-sm:gap-0.5 max-sm:rounded-full max-sm:p-1"
      >
        {filters.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => choose(option)}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm whitespace-nowrap transition ${
              filter === option
                ? 'border-slate-900 bg-slate-900 font-semibold text-white dark:border-white dark:bg-white dark:text-slate-900 max-sm:border-transparent max-sm:bg-accent-600 max-sm:dark:bg-accent-400 max-sm:dark:text-slate-950 phone-glow'
                : 'border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 max-sm:border-transparent max-sm:bg-transparent max-sm:dark:border-transparent max-sm:dark:bg-transparent max-sm:dark:text-slate-400'
            }`}
          >
            {t(`tracker.sessions.filter.${option}`)}
          </button>
        ))}
      </div>

      {/* key: a new filter starts a fresh list, so nothing from the last one is left behind */}
      <SessionList key={filter} filter={filter} />
    </div>
  )
}

function SessionList({ filter }: { filter: Filter }) {
  const { t, i18n } = useTranslation()
  const kind = filter === 'all' ? null : filter
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Goes up when you come back after a while, which makes the effect below load the list again
  const [round, setRound] = useState(0)
  const online = useOnline()

  function reload() {
    setError(null)
    setRound((count) => count + 1)
  }

  useRefreshOnReturn(reload)

  useEffect(() => {
    let cancelled = false
    getSessions(kind)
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
  }, [kind, round])

  // The next 20, older than the last one shown
  async function loadMore(current: SessionListItem[]) {
    const last = current.at(-1)
    if (!last) return
    setLoadingMore(true)
    setError(null)
    try {
      const page = await getSessions(kind, last)
      setSessions([...current, ...page])
      setHasMore(page.length === PAGE_SIZE)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  const months = sessions ? byMonth(sessions, i18n.language) : []

  return (
    <>
      {/* Pip scrolling a phone until the first sessions arrive */}
      {!sessions && !error && (
        <PipLoader move={phoneMove} title={t('tracker.sessions.loadingTitle')}>
          <PhoneCard />
        </PipLoader>
      )}

      {sessions?.length === 0 && <NoSessionsCard kind={kind} />}

      {months.map((month, index) => {
        // A month's count shows once all of it is here: an older month follows, or there's no more
        const complete = index < months.length - 1 || !hasMore
        return (
          <section key={month.key} aria-labelledby={`month-${month.key}`} className="max-w-2xl">
            <h2
              id={`month-${month.key}`}
              className="flex justify-between gap-3 font-sans text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400 max-sm:mb-3"
            >
              <span className="phone-eyebrow">{month.label}</span>
              {complete && (
                <span className="font-medium tracking-normal normal-case">{t('tracker.sessions.monthCount', { count: month.sessions.length })}</span>
              )}
            </h2>
            {/* On phones (dark and light) each session is its own floating tile (Part 94) */}
            <ul className="desk-slab mt-1.5 divide-y divide-slate-100 rounded-[18px] border border-slate-200 bg-white px-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 max-sm:space-y-3 max-sm:divide-y-0 max-sm:border-0 max-sm:bg-transparent max-sm:px-0">
              {month.sessions.map((session) => (
                <li key={session.id} className="phone-slab max-sm:border max-sm:px-3">
                  <SessionRow session={session} />
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      {/* Nothing shown yet and no connection: say so, and it loads again once the connection is back */}
      {error && !sessions && !online && <OfflineCard onRetry={reload} />}
      {error && (sessions || online) && (
        <p role="alert" className={formError}>
          {error}
        </p>
      )}

      {sessions && hasMore && (
        <button
          type="button"
          disabled={loadingMore}
          onClick={() => loadMore(sessions)}
          className={`${secondaryButton} disabled:cursor-wait disabled:opacity-60`}
        >
          {loadingMore ? t('tracker.sessions.loadingMore') : t('tracker.sessions.loadMore')}
        </button>
      )}
    </>
  )
}
