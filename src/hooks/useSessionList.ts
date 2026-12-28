import { useEffect, useState } from 'react'
import { endOfMonth, storedNames } from '../lib/sessionSearch'
import { getSessionMonths, getSessions, type MonthCount, type SessionKind, type SessionListItem } from '../lib/tracker'
import { useRefreshOnReturn } from './useRefreshOnReturn'

// The API sends this many sessions at a time
const PAGE_SIZE = 20

export type SessionQuery = {
  kind: SessionKind | null // null for every kind
  text?: string // what you searched for
  month?: string | null // start at this month ("2026-12") instead of the newest session
  withMonths?: boolean // also count the sessions in each month
}

type List = {
  key: string // what it's the answer to
  sessions: SessionListItem[]
  hasMore: boolean
  months: MonthCount[] | null // null when not asked for, or they didn't load
}

const message = (err: unknown) => (err instanceof Error ? err.message : String(err))

// Your saved sessions for History, 20 at a time. When you change what you're looking for, the old answer stays
// until the new one is here (`stale`), so the list doesn't jump while you type.
export function useSessionList({ kind, text = '', month = null, withMonths = false }: SessionQuery) {
  const key = JSON.stringify([kind, text, month])
  const [list, setList] = useState<List | null>(null)
  const [error, setError] = useState<{ key: string; text: string } | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  // Goes up when you come back after a while, which makes the effect below load the list again
  const [round, setRound] = useState(0)

  function reload() {
    setError(null)
    setRound((count) => count + 1)
  }

  useRefreshOnReturn(reload)

  useEffect(() => {
    let cancelled = false
    const find = { text, names: storedNames(text) }
    Promise.all([
      getSessions(kind, undefined, { ...find, before: month ? endOfMonth(month) : undefined }),
      // the list is worth showing without its counts
      withMonths ? getSessionMonths(kind, find).catch(() => null) : null,
    ])
      .then(([sessions, months]) => {
        if (cancelled) return
        setList({ key, sessions, hasMore: sessions.length === PAGE_SIZE, months })
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError({ key, text: message(err) })
      })
    return () => {
      cancelled = true
    }
  }, [key, kind, text, month, withMonths, round])

  // The next 20, older than the last one shown
  async function loadMore() {
    const last = list?.sessions.at(-1)
    if (!list || !last) return
    setLoadingMore(true)
    setError(null)
    try {
      const page = await getSessions(kind, last, { text, names: storedNames(text) })
      // Only onto the list it continues: it may have been loaded again, or be another one by now
      setList((current) =>
        current?.sessions === list.sessions ? { ...current, sessions: [...current.sessions, ...page], hasMore: page.length === PAGE_SIZE } : current,
      )
    } catch (err) {
      setError({ key, text: message(err) })
    } finally {
      setLoadingMore(false)
    }
  }

  return {
    sessions: list?.sessions ?? null,
    hasMore: list?.hasMore ?? false,
    months: list?.months ?? null,
    stale: list !== null && list.key !== key,
    error: error?.key === key ? error.text : null,
    loadingMore,
    loadMore,
    reload,
  }
}
