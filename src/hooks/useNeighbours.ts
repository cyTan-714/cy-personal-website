import { useEffect, useRef, useState } from 'react'
import { getNeighbours, type Neighbour } from '../lib/community'

type Shown = { search: string; you: Neighbour; neighbours: Neighbour[]; count: number; page: number }

// The islands in the neighbourhood: yours, and as many neighbours as you've been past. A new search keeps the old islands
// until its own are here.
export function useNeighbours(search: string) {
  const [shown, setShown] = useState<Shown | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const loading = useRef(false)

  useEffect(() => {
    let cancelled = false
    getNeighbours(1, search)
      .then(({ you, neighbours, count }) => {
        if (cancelled) return
        setShown({ search, you, neighbours, count, page: 1 })
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [search, attempt])

  // The next page. It's asked for ahead of time, so when it fails nothing is said: the next swipe asks again.
  async function loadMore() {
    if (!shown || loading.current || shown.search !== search || shown.neighbours.length >= shown.count) return
    loading.current = true
    try {
      const next = await getNeighbours(shown.page + 1, search)
      setShown((now) => {
        if (now?.search !== search || now.page !== shown.page) return now
        // someone who trained in the meantime moved up, and pushed a neighbour you already have onto this page
        const known = new Set(now.neighbours.map(({ member }) => member.handle))
        const more = next.neighbours.filter(({ member }) => !known.has(member.handle))
        // nobody new: that was everyone
        const count = next.neighbours.length === 0 ? now.neighbours.length : next.count
        return { ...now, neighbours: [...now.neighbours, ...more], count, page: now.page + 1 }
      })
    } catch {
      // see above
    } finally {
      loading.current = false
    }
  }

  return { shown, error, loadMore, reload: () => setAttempt((count) => count + 1) }
}
