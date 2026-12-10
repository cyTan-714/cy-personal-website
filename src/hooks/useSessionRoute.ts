import { useEffect, useState } from 'react'
import { getRoute, type SessionRoute } from '../lib/tracker'

export type RouteState = { status: 'none' } | { status: 'loading' } | { status: 'failed' } | { status: 'ready'; route: SessionRoute }

// A run's or hike's route for its page, once the page knows it has one. Nothing is asked for a
// session without a route (the gym, bouldering, or a run added by hand). retry loads it again.
export function useSessionRoute(sessionId: number, hasRoute: boolean) {
  // Each answer is kept with the request it answers, so an old one never shows for a new request
  const [answer, setAnswer] = useState<{ key: string; route: SessionRoute | null } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const key = `${sessionId}:${attempt}`

  useEffect(() => {
    if (!hasRoute) return
    let cancelled = false
    getRoute(sessionId)
      .then((route) => {
        if (!cancelled) setAnswer({ key: `${sessionId}:${attempt}`, route })
      })
      .catch(() => {
        if (!cancelled) setAnswer({ key: `${sessionId}:${attempt}`, route: null })
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, hasRoute, attempt])

  let state: RouteState
  if (!hasRoute) state = { status: 'none' }
  else if (answer?.key !== key) state = { status: 'loading' }
  else state = answer.route ? { status: 'ready', route: answer.route } : { status: 'failed' }
  return { state, retry: () => setAttempt((count) => count + 1) }
}
