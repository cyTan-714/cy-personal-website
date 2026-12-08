import { useEffect, useState } from 'react'
import { ApiError } from '../lib/api'
import type { Cursor, KudosSummary, PublicFeed, PublicSession } from '../lib/publicTracker'

// The loading, paging and "See it as a visitor" switch that the tracker page and members' pages share.
// fetchPage loads the page (with asVisitor for what visitors see), feedOf says where its first sessions
// are, and fetchOlder loads the ones older than the last shown. Pass functions that stay the same
// between renders (module functions, or useCallback), or the page loads again on every render.
export function usePublicLog<T>(
  fetchPage: (asVisitor: boolean) => Promise<T>,
  feedOf: (page: T) => PublicFeed,
  fetchOlder: (last: Cursor, asVisitor: boolean) => Promise<PublicFeed>,
) {
  // Whether a signed-in member asked to see the page the way visitors do
  const [asVisitor, setAsVisitor] = useState(false)
  const [page, setPage] = useState<T | null>(null)
  // Every session shown so far: the first page, then the older ones "Show older sessions" added
  const [sessions, setSessions] = useState<PublicSession[]>([])
  // The API answered 404: no such page
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Goes up with each Try again, which makes the effect below load the page again
  const [attempt, setAttempt] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)

  // The page, and again when you switch views or try again. On the free server, the first request
  // may have to wait for it to wake up.
  useEffect(() => {
    let cancelled = false
    fetchPage(asVisitor)
      .then((result) => {
        if (cancelled) return
        const feed = feedOf(result)
        setPage(result)
        setSessions(feed.sessions)
        setHasMore(feed.hasMore)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setMissing(true)
        else setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [fetchPage, feedOf, asVisitor, attempt])

  // Your own view or the visitors'. The page loads again for the new view.
  function switchView(next: boolean) {
    setPage(null)
    setSessions([])
    setMoreError(null)
    setAsVisitor(next)
  }

  function retry() {
    setError(null)
    setAttempt((count) => count + 1)
  }

  // The next page, older than the last session shown
  async function loadOlder() {
    const last = sessions.at(-1)
    if (!last) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const feed = await fetchOlder(last, asVisitor)
      setSessions((shown) => [...shown, ...feed.sessions])
      setHasMore(feed.hasMore)
    } catch (err) {
      setMoreError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  // A session's kudos changed (you tapped Kudos, or the API answered)
  function setKudos(sessionId: number, kudos: KudosSummary) {
    setSessions((shown) =>
      shown.map((session) => (session.id === sessionId ? { ...session, kudosCount: kudos.count, gaveKudos: kudos.gave } : session)),
    )
  }

  return { asVisitor, switchView, page, sessions, missing, error, retry, hasMore, loadingMore, moreError, loadOlder, setKudos }
}
