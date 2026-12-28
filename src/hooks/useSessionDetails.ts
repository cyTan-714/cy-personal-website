import { useEffect, useState } from 'react'
import { ApiError } from '../lib/api'
import { getSession, type SessionDetail } from '../lib/tracker'
import { useRefreshOnReturn } from './useRefreshOnReturn'

// One saved session's details at a time, for the board beside History's trail. The ones you've opened are kept while
// you're on the page, so going back to one shows it at once, and it's loaded again behind that.
export function useSessionDetails(id: number) {
  const [opened, setOpened] = useState<Record<number, SessionDetail>>({})
  const [error, setError] = useState<{ id: number; text: string; gone: boolean } | null>(null)
  const [round, setRound] = useState(0)

  function reload() {
    setError(null)
    setRound((count) => count + 1)
  }

  useRefreshOnReturn(reload)

  useEffect(() => {
    let cancelled = false
    getSession(id)
      .then((session) => {
        if (cancelled) return
        setOpened((current) => ({ ...current, [id]: session }))
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError({ id, text: err instanceof Error ? err.message : String(err), gone: err instanceof ApiError && err.status === 404 })
      })
    return () => {
      cancelled = true
    }
  }, [id, round])

  const failed = error?.id === id ? error : null
  // gone: deleted, or not one of yours
  return { details: opened[id] ?? null, error: failed?.text ?? null, gone: failed?.gone ?? false, reload }
}
