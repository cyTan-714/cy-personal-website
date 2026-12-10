import { useEffect, useState } from 'react'
import { getRoute, getSessions, type RoutePoint } from '../lib/tracker'

export type LastRoute =
  | { status: 'loading' }
  | { status: 'none' }
  | { status: 'ready'; sessionId: number; type: 'run' | 'hike'; points: RoutePoint[] }

// How many of your latest runs and hikes are tried for a route (one added by hand has none)
const TRIES = 3

// Your latest run or hike that has a route, for the Privacy zones map: the zone starts where it
// started, and "See what others see" shows it cut.
export function useLastRoute(): LastRoute {
  const [state, setState] = useState<LastRoute>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    async function find(): Promise<LastRoute> {
      // The newest of each, newest first, like ->orderByDesc('started_at') across both lists
      const [runs, hikes] = await Promise.all([getSessions('run'), getSessions('hike')])
      const latest = [...runs, ...hikes].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt)).slice(0, TRIES)
      for (const session of latest) {
        try {
          const route = await getRoute(session.id)
          return { status: 'ready', sessionId: session.id, type: session.type === 'hike' ? 'hike' : 'run', points: route.points }
        } catch {
          // No route (404): try the one before
        }
      }
      return { status: 'none' }
    }
    find()
      .then((found) => {
        if (!cancelled) setState(found)
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'none' })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
