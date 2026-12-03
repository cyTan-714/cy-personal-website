import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { linkEvent, track, trackPageView } from '../lib/track'

// Counts visits for the stats page: a page view each time the page changes, and clicks
// on links worth knowing about (email, GitHub, LinkedIn, the resume PDF).
// Like ScrollToTop, it shows nothing on screen.
export default function VisitTracker() {
  const { pathname } = useLocation()

  useEffect(() => {
    trackPageView(pathname)
  }, [pathname])

  // One click listener for the whole page instead of one on every link, like jQuery's
  // $(document).on('click', 'a', ...). closest('a') finds the link even when the click
  // lands on text or an icon inside it.
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest('a') : null
      const name = link ? linkEvent(link.href) : null
      if (name) {
        track(name)
      }
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [])

  return null
}
