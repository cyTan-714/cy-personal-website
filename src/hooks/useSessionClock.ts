import { useEffect, useState } from 'react'
import type { PendingSession } from '../lib/pendingSession'
import { formatClock } from '../lib/tracker'

// A running session's time so far, like "12:34", for the resume bar and Home's island card. Null for a
// session added afterwards, or one that's finished but not saved yet.
export function useSessionClock(session: PendingSession): string | null {
  const startedAt = session.mode === 'live' && !session.reviewing ? session.startedAt : null
  const [now, setNow] = useState(() => Date.now())

  // The clock moves on once a second. setNow runs in the timer's callback, not in the effect itself, so
  // it only draws again when the second changes.
  useEffect(() => {
    if (startedAt === null) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [startedAt])

  return startedAt === null ? null : formatClock(Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000)))
}
