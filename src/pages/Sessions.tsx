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
import HistoryTrail from '../components/history/HistoryTrail'
import KindFilter, { type Filter } from '../components/history/KindFilter'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { useScreen } from '../hooks/useScreen'
import { useSessionList } from '../hooks/useSessionList'
import { phoneMove } from '../lib/pip/phone'
import { SPORTS } from '../lib/activities'
import { sessionsByMonth } from '../lib/sessionMonths'
import { SEARCH_MAX, isMonth, monthName } from '../lib/sessionSearch'
import { SESSION_TYPES, getSessionKinds, type SessionKind } from '../lib/tracker'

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

// The History tab: every session you've saved, of every kind, newest first and grouped by month,
// with All and the kinds you've logged to narrow it down, the most logged first. Each one opens its page,
// where you can change who sees it, edit it or delete it. What you're looking at lives in the address (like a query
// string in Laravel), so Back and a shared link keep it: ?type=gym&q=bench&month=2026-10.
// Phones and tablets have Pip's trail, with the search and the months; computers follow in Part 146.
export default function Sessions() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.sessions.title') })
  const screen = useScreen()
  const [params, setParams] = useSearchParams()
  const filter = readFilter(params.get('type'))
  const text = (params.get('q') ?? '').slice(0, SEARCH_MAX)
  const month = params.get('month')
  const kinds = useKinds()
  // The chosen one always has its button, even from a link to a kind you haven't logged
  const filters: Filter[] = ['all', ...kinds, ...(filter === 'all' || kinds.includes(filter) ? [] : [filter])]

  // replace: narrowing the list down doesn't add a step to Back. A new search or kind starts at the newest again.
  function show(next: { type?: Filter; q?: string; month?: string | null }) {
    const { type, q, month: from } = { type: filter, q: text, month: null, ...next }
    setParams({ ...(type !== 'all' && { type }), ...(q && { q }), ...(from && { month: from }) }, { replace: true })
  }

  if (screen !== 'desk') {
    return (
      <>
        <meta name="robots" content="noindex" />
        <HistoryTrail
          filters={filters}
          filter={filter}
          text={text}
          month={isMonth(month) ? month : null}
          onChoose={(type) => show({ type })}
          onSearch={(q) => show({ q })}
          onMonth={(from) => show({ month: from })}
        />
      </>
    )
  }

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <PageHeader title={t('tracker.sessions.title')} intro={t('tracker.sessions.intro')} />
      <KindFilter filters={filters} chosen={filter} onChoose={(type) => show({ type, q: '' })} />
      {/* key: a new filter starts a fresh list, so nothing from the last one is left behind */}
      <SessionList key={filter} filter={filter} />
    </div>
  )
}

function SessionList({ filter }: { filter: Filter }) {
  const { t } = useTranslation()
  const kind = filter === 'all' ? null : filter
  const { sessions, hasMore, error, loadingMore, loadMore, reload } = useSessionList({ kind })
  const online = useOnline()
  const months = sessions ? sessionsByMonth(sessions) : []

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
              <span className="phone-eyebrow">{monthName(month.key)}</span>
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
          onClick={loadMore}
          className={`${secondaryButton} disabled:cursor-wait disabled:opacity-60`}
        >
          {loadingMore ? t('tracker.sessions.loadingMore') : t('tracker.sessions.loadMore')}
        </button>
      )}
    </>
  )
}
