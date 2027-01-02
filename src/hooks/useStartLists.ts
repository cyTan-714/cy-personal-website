import { useEffect, useState } from 'react'
import { getPlaces, getWorkouts, type PlaceListItem, type WorkoutListItem } from '../lib/tracker'

// After this long without an answer, the server is probably asleep, so the page says so
const SLOW_MS = 2500

// Your workouts and the climbing places, for choosing what to start: on "What are we logging?" and in the sheet of a
// place on the island. They come separately, so the gym can start even if the places are slow. null: not here yet.
export function useStartLists() {
  const [workouts, setWorkouts] = useState<WorkoutListItem[] | null>(null)
  const [places, setPlaces] = useState<PlaceListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [late, setLate] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => setLate(true), SLOW_MS)
    const failed = (err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : String(err))
    }
    getWorkouts()
      .then((list) => {
        if (!cancelled) setWorkouts(list)
      })
      .catch(failed)
      .finally(() => clearTimeout(timer))
    getPlaces()
      .then((list) => {
        if (!cancelled) setPlaces(list)
      })
      .catch(failed)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  return { workouts, places, error, waking: late && !workouts && !error }
}
