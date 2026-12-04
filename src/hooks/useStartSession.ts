import { useState } from 'react'
import { useNavigate } from 'react-router'
import { boulderingSession, loadPending, savePending, startLive, startPast } from '../lib/pendingSession'
import { getDraft, getGrading, getSettings, type PlaceListItem } from '../lib/tracker'

// Starts a session. From a workout: live (loads last time's sets, then opens the live page) or
// added afterwards (opens the page that asks when it was). At a bouldering place: live or added
// afterwards, both on the bouldering page. If a session is already in progress, it goes to the
// start page instead, where you can continue or discard it.
export function useStartSession() {
  const navigate = useNavigate()
  const [startingId, setStartingId] = useState<number | null>(null) // the workout being started
  const [startingPlaceId, setStartingPlaceId] = useState<number | null>(null) // the place being started at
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

  // The grade lists come along, so logging problems works even if the server goes quiet,
  // and the settings say who sees a new session by default
  async function startBouldering(mode: 'live' | 'past', place: PlaceListItem) {
    if (loadPending()) {
      navigate('/dashboard/log')
      return
    }
    setError(null)
    setStartingPlaceId(place.id)
    try {
      const [grading, settings] = await Promise.all([getGrading(), getSettings()])
      savePending(boulderingSession(mode, place, grading, settings.defaultVisibility))
      navigate('/dashboard/log/bouldering')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setStartingPlaceId(null)
    }
  }

  return { start, startBouldering, startingId, startingPlaceId, error }
}
