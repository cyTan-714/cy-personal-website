import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { OwnActivity, Sport } from '../lib/activities'
import { activitySession, boulderingSession, footSession, loadPending, savePending, startLive, startPast, type PendingFoot } from '../lib/pendingSession'
import { getDraft, getGrading, getSettings, type PlaceListItem, type Visibility } from '../lib/tracker'

// How long a run, a hike or another sport waits for your default visibility before starting with "Only me". The form
// doesn't need the server, so a sleeping one shouldn't hold it up; the wrap-up still lets you choose.
const SETTINGS_WAIT_MS = 3000

function defaultVisibility(): Promise<Visibility> {
  const fallback = new Promise<Visibility>((resolve) => setTimeout(() => resolve('private'), SETTINGS_WAIT_MS))
  const fromSettings = getSettings()
    .then((settings) => settings.defaultVisibility)
    .catch((): Visibility => 'private')
  return Promise.race([fromSettings, fallback])
}

// Starts a session. From a workout: live (loads last time's sets, then opens the live page) or
// added afterwards (opens the page that asks when it was). At a bouldering place: live or added
// afterwards, both on the bouldering page. A run or hike: always added afterwards, from a GPX file
// or by hand. Another sport: always added afterwards too. If a session is already in progress, it goes to the start page instead, where you can
// continue or discard it.
//
// day: the day a session added afterwards starts out with, when it isn't today.
export function useStartSession(day?: string) {
  const navigate = useNavigate()
  const [startingId, setStartingId] = useState<number | null>(null) // the workout being started
  const [startingPlaceId, setStartingPlaceId] = useState<number | null>(null) // the place being started at
  const [error, setError] = useState<string | null>(null)
  const [startingFoot, setStartingFoot] = useState<PendingFoot['how'] | null>(null) // a run or hike being started
  const [startingActivity, setStartingActivity] = useState<{ sport: Sport; ownId: number | null } | null>(null) // another sport being started

  async function start(mode: 'live' | 'past', workout: { id: number; name: string }) {
    if (loadPending()) {
      navigate('/dashboard/log')
      return
    }
    setError(null)
    if (mode === 'past') {
      savePending(startPast(workout, day))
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
      savePending(boulderingSession(mode, place, grading, settings.defaultVisibility, day))
      navigate('/dashboard/log/bouldering')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setStartingPlaceId(null)
    }
  }

  async function startFoot(how: PendingFoot['how'], type: 'run' | 'hike' = 'run') {
    if (loadPending()) {
      navigate('/dashboard/log')
      return
    }
    setError(null)
    setStartingFoot(how)
    savePending(footSession(how, await defaultVisibility(), day, type))
    navigate('/dashboard/log/foot')
  }

  // One of the five sports, one of your own activities, or Other without one to add your own
  async function startActivity(sport: Sport, own: OwnActivity | null, on = day) {
    if (loadPending()) {
      navigate('/dashboard/log')
      return
    }
    setError(null)
    setStartingActivity({ sport, ownId: own?.id ?? null })
    savePending(activitySession(sport, own, await defaultVisibility(), on))
    navigate('/dashboard/log/activity')
  }

  return { start, startBouldering, startFoot, startActivity, startingId, startingPlaceId, startingFoot, startingActivity, error }
}
