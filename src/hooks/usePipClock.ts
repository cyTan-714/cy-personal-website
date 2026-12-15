import { useEffect, useRef } from 'react'

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Calls onFrame with the time (ms) since the component appeared, once per screen frame, for Pip's
// loading screens. Everything on one screen that uses it (Pip, the card) starts together, so they
// keep the same beat. Members who asked their phone for less motion get one still moment (stillAt)
// instead, drawn again after each render (a theme switch).
export function usePipClock(onFrame: (ms: number) => void, stillAt = 0) {
  // the newest onFrame, so the loop always draws with the current theme and text without restarting
  const latest = useRef(onFrame)
  useEffect(() => {
    latest.current = onFrame
  })
  const reduced = reducedMotion()

  useEffect(() => {
    if (reduced) return
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      latest.current(now - start)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced])

  useEffect(() => {
    if (reduced) latest.current(stillAt)
  })
}
