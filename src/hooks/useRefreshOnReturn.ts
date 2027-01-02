import { useEffect, useEffectEvent } from 'react'
import { SESSIONS_CHANGED } from '../lib/sessionsChanged'

// How long the page has to be out of sight before coming back loads it again
const AWAY_MS = 60_000

// Calls refresh when you come back to the page after a minute or more away: another app, the phone
// locked, another tab. The installed app has no pull-to-refresh, and iPhone keeps it paused in memory,
// so without this Home could show yesterday's numbers. Like a Laravel page that reloads its data when
// you return, but only the data: what's on screen stays until the new answer arrives. It also calls it
// when the device is back online, so a page that couldn't load offline loads by itself, and when a session
// was saved over the page ("I trained today" in a place's start sheet), so the week's count is right at once.
export function useRefreshOnReturn(refresh: () => void) {
  // useEffectEvent: always the latest refresh, without starting the listener again on every render
  const onReturn = useEffectEvent(refresh)

  useEffect(() => {
    let hiddenAt: number | null = null
    function handleChange() {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now()
        return
      }
      if (hiddenAt !== null && Date.now() - hiddenAt >= AWAY_MS) onReturn()
      hiddenAt = null
    }
    function handleNow() {
      onReturn()
    }
    document.addEventListener('visibilitychange', handleChange)
    window.addEventListener('online', handleNow)
    window.addEventListener(SESSIONS_CHANGED, handleNow)
    return () => {
      document.removeEventListener('visibilitychange', handleChange)
      window.removeEventListener('online', handleNow)
      window.removeEventListener(SESSIONS_CHANGED, handleNow)
    }
  }, [])
}
