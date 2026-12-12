import { useCallback, useEffect, useState } from 'react'
import { loadGuide, saveGuide, type GuideState, type GuideStep } from '../lib/footGuide'
import { getSessions } from '../lib/tracker'

// The runs and hikes guide on this browser, and the ways to move it on. With check (Add a run or hike),
// it first asks whether you have any runs or hikes yet: none starts the guide, any ends it. That's
// asked once; the answer is kept.
export function useFootGuide(check = false) {
  const [state, setState] = useState(loadGuide)

  const change = useCallback((next: GuideState) => {
    saveGuide(next)
    setState(next)
  }, [])

  useEffect(() => {
    if (!check || state.started || state.over) return
    let cancelled = false
    Promise.all([getSessions('run'), getSessions('hike')])
      .then(([runs, hikes]) => {
        if (cancelled) return
        const now = loadGuide()
        change(runs.length + hikes.length === 0 ? { ...now, started: true } : { ...now, over: true })
      })
      .catch(() => {
        // No answer: no guide this time, and it asks again next visit
      })
    return () => {
      cancelled = true
    }
  }, [check, state.started, state.over, change])

  return {
    active: state.started && !state.over,
    over: state.over,
    seen: state.seen,
    tipSeen: state.tipSeen,
    // Next or Got it on a step
    see: (step: GuideStep) => change({ ...state, seen: [...state.seen.filter((s) => s !== step), step] }),
    // Back: that step shows again
    unsee: (step: GuideStep) => change({ ...state, seen: state.seen.filter((s) => s !== step) }),
    // Skip, Esc, or Got it on the last step
    end: () => change({ ...state, over: true }),
    // Show me around: the steps again from the start, for anyone
    replay: () => change({ ...state, started: true, over: false, seen: [] }),
    // Any way out of the last tip
    seeTip: () => change({ ...state, tipSeen: true }),
  }
}
