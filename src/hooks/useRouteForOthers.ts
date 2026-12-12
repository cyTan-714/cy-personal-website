import { useEffect, useState } from 'react'
import { getRouteForOthers, type RoutePiece } from '../lib/tracker'

export type OthersState = { status: 'none' } | { status: 'loading' } | { status: 'failed' } | { status: 'ready'; pieces: RoutePiece[] }

// One of your routes as everyone else gets it, cut by your privacy zones as they are now. ask is 0
// until it's wanted; each new ask loads it again, so a zone just saved shows straight away.
export function useRouteForOthers(sessionId: number | null, ask: number): OthersState {
  // Each answer is kept with the ask it answers, so an old one never shows for a new ask
  const [answer, setAnswer] = useState<{ key: string; pieces: RoutePiece[] | null } | null>(null)
  const key = `${sessionId}:${ask}`

  useEffect(() => {
    if (sessionId === null || ask === 0) return
    let cancelled = false
    getRouteForOthers(sessionId)
      .then((route) => {
        if (!cancelled) setAnswer({ key: `${sessionId}:${ask}`, pieces: route.pieces })
      })
      .catch(() => {
        if (!cancelled) setAnswer({ key: `${sessionId}:${ask}`, pieces: null })
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, ask])

  if (sessionId === null || ask === 0) return { status: 'none' }
  if (answer?.key !== key) return { status: 'loading' }
  return answer.pieces ? { status: 'ready', pieces: answer.pieces } : { status: 'failed' }
}
