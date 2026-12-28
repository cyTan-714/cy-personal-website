import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import HistoryTrail from '../components/history/HistoryTrail'
import type { Filter } from '../components/history/KindFilter'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { SPORTS } from '../lib/activities'
import { SEARCH_MAX, isMonth } from '../lib/sessionSearch'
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
// string in Laravel), so Back and a shared link keep it: ?type=gym&q=bench&month=2026-10&session=12.
export default function Sessions() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.sessions.title') })
  const [params, setParams] = useSearchParams()
  const filter = readFilter(params.get('type'))
  const text = (params.get('q') ?? '').slice(0, SEARCH_MAX)
  const month = isMonth(params.get('month')) ? params.get('month') : null
  const session = Number(params.get('session'))
  const kinds = useKinds()
  // The chosen one always has its button, even from a link to a kind you haven't logged
  const filters: Filter[] = ['all', ...kinds, ...(filter === 'all' || kinds.includes(filter) ? [] : [filter])]

  // A new search or kind starts at the newest again, with its first session on the board
  function address(next: { type?: Filter; q?: string; month?: string | null; session?: number }) {
    const { type, q, month: from, session: open } = { type: filter, q: text, month: null, session: null, ...next }
    return new URLSearchParams({ ...(type !== 'all' && { type }), ...(q && { q }), ...(from && { month: from }), ...(open && { session: String(open) }) })
  }

  // replace: narrowing the list down doesn't add a step to Back
  const show = (next: Parameters<typeof address>[0]) => setParams(address(next), { replace: true })

  return (
    <>
      <meta name="robots" content="noindex" />
      <HistoryTrail
        filters={filters}
        filter={filter}
        text={text}
        month={month}
        open={Number.isInteger(session) && session > 0 ? session : null}
        onChoose={(type) => show({ type })}
        onSearch={(q) => show({ q })}
        onMonth={(from) => show({ month: from })}
        boardLink={(id) => `/dashboard/sessions?${address({ month, session: id })}`}
      />
    </>
  )
}
