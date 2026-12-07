import { useEffect, useRef, useState } from 'react'
import { ApiError, apiFetch } from '../lib/api'
import { cacheSummary, readCachedSummary, summarize, type TrainingSummary } from '../lib/latelyTraining'
import type { PublicTracker } from '../lib/publicTracker'

// Every state the tile can be in:
// waiting: not near the screen yet, so nothing has been asked
// loading: asked; waking turns true once it's taking long enough that the free server must be asleep
// ready: the summary; empty: the log isn't public (404); error: no answer even after retrying
export type TrainingState =
  | { status: 'waiting' }
  | { status: 'loading'; waking: boolean }
  | { status: 'ready'; summary: TrainingSummary }
  | { status: 'empty' }
  | { status: 'error' }

// Render's free plan sleeps after a quiet spell and takes up to about a minute to wake. While it
// wakes, a request can hang or fail with 502 or 503, so the hook says so after a few seconds and
// quietly tries again every 5 seconds, a few times, before giving up and offering Try again.
const WAKING_AFTER_MS = 4000
const RETRY_AFTER_MS = 5000
const MAX_TRIES = 4

// No reply at all, or the gateway's "not ready yet" answers, mean the server is still waking
const stillWaking = (error: unknown) => !(error instanceof ApiError) || error.status === 0 || error.status >= 502

// Loads the tile's data once the tile comes near the screen, so a visitor who never scrolls down
// to it (on a phone) doesn't make the server wake up for nothing. A summary from earlier in the
// visit shows at once without asking again.
export function useLatelyTraining() {
  const ref = useRef<HTMLElement>(null)
  const [cached] = useState(readCachedSummary)
  const [state, setState] = useState<TrainingState>(cached ? { status: 'ready', summary: cached } : { status: 'waiting' })
  // Each increase starts a round of tries: the first when the tile comes near the screen, then Try again
  const [round, setRound] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (cached || !element) return
    // rootMargin: start a little before the tile is on screen, so it's often ready when it arrives
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        setState({ status: 'loading', waking: false })
        setRound(1)
      },
      { rootMargin: '200px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [cached])

  useEffect(() => {
    if (round === 0) return
    // cancelled: the visitor left the page, so a late answer mustn't touch the state
    let cancelled = false
    let tries = 0
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    const wakingTimer = setTimeout(() => {
      setState((current) => (current.status === 'loading' ? { status: 'loading', waking: true } : current))
    }, WAKING_AFTER_MS)

    const attempt = () => {
      tries++
      apiFetch<PublicTracker>('/api/public/tracker')
        .then((page) => {
          if (cancelled) return
          const summary = summarize(page)
          cacheSummary(summary)
          setState({ status: 'ready', summary })
        })
        .catch((error: unknown) => {
          if (cancelled) return
          if (error instanceof ApiError && error.status === 404) {
            setState({ status: 'empty' })
          } else if (stillWaking(error) && tries < MAX_TRIES) {
            setState({ status: 'loading', waking: true })
            retryTimer = setTimeout(attempt, RETRY_AFTER_MS)
          } else {
            setState({ status: 'error' })
          }
        })
    }
    attempt()

    return () => {
      cancelled = true
      clearTimeout(wakingTimer)
      clearTimeout(retryTimer)
    }
  }, [round])

  const tryAgain = () => {
    setState({ status: 'loading', waking: true })
    setRound((current) => current + 1)
  }

  return { ref, state, tryAgain }
}
