import { useState } from 'react'
import { useNavigate } from 'react-router'
import { loadPending, savePending, startLive, startPast } from '../lib/pendingSession'
import { getDraft } from '../lib/tracker'

// Starts a session from a workout: live (loads last time's sets, then opens the live page)
// or added afterwards (opens the page that asks when it was). If a session is already in
// progress, it goes to the start page instead, where you can continue or discard it.
export function useStartSession() {
  const navigate = useNavigate()
  const [startingId, setStartingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function start(mode: 'live' | 'past', workout: { id: number; name: string }) {
    if (loadPending()) {
      navigate('/dashboard/log')
      return
    }
    setError(null)
    if (mode === 'past') {
      savePending(startPast(workout))
      navigate('/dashboard/log/past')
      return
    }
    setStartingId(workout.id)
    try {
      savePending(startLive(await getDraft(workout.id)))
      navigate('/dashboard/log/live')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setStartingId(null)
    }
  }

  return { start, startingId, error }
}
