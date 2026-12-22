import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { setThemeColor } from '../lib/themeColor'
import { setTouchIcon } from '../lib/touchIcon'
import { isTrackerPath } from '../lib/trackerRoutes'
import AppBackLink from './AppBackLink'
import ConnectionBar from './ConnectionBar'
import Footer from './Footer'
import Navbar from './Navbar'
import PageErrorBoundary from './PageErrorBoundary'
import PageLoading from './PageLoading'
import ScrollToTop from './ScrollToTop'
import UpdateBar from './UpdateBar'
import VisitTracker from './VisitTracker'

// The frame shared by every page: menu on top, footer at the bottom,
// and the current page in between. On phones the private tracker pages have tabs at the bottom
// instead (see TrackerLayout), so the footer steps aside there and the page starts higher.
// CY's World pages with a picture beside the text
const WIDE_PATHS = ['/', '/about', '/resume', '/contact', '/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/confirm-email', '/tracker']

export default function Layout() {
  const { pathname } = useLocation()
  const tracker = isTrackerPath(pathname)
  // CY's World pages are wider, for their pictures beside the text (Parts 112 to 119)
  const home = WIDE_PATHS.includes(pathname) || pathname.startsWith('/projects')

  // The icon iPhone uses when you add the page to your Home Screen: the dumbbell on tracker pages
  useEffect(() => setTouchIcon(tracker), [tracker])

  // CY's World (Part 111): the public pages say so on <html>, so the status bar can take the sky's
  // colour (lib/themeColor) and the theme switch can play its dusk fade
  useEffect(() => {
    document.documentElement.toggleAttribute('data-world', !tracker)
    setThemeColor(document.documentElement.classList.contains('dark'))
  }, [tracker])

  // The env() paddings keep the page clear of a phone's notch when it's turned sideways
  // (index.html's viewport-fit=cover lets the page use the whole screen)
  return (
    <div
      className={`relative flex min-h-screen flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-slate-700 dark:text-slate-300 ${tracker ? 'phone-page desk-page bg-slate-50 dark:bg-slate-950' : 'world-page world-colours'}`}
    >
      {/* The public pages are CY's World (Part 111): a peach sky, or a night sky with a few stars
          (world-page and world-stars in index.css). Tracker pages have the accent glowing at the top on
          phones (phone-page), and from 640px a warm page with a little of the peach sky at the top
          (desk-page) instead. */}
      {!tracker && <div aria-hidden="true" className="world-stars" />}
      <ScrollToTop />
      <VisitTracker />
      <Navbar />
      {/* relative lifts the page above the dot pattern */}
      <main className={`relative mx-auto w-full flex-1 px-6 ${home ? 'max-w-[82rem] pt-6 pb-12 sm:pt-8' : 'max-w-5xl py-12'} ${tracker ? 'desk-main max-sm:px-4 max-sm:pt-6' : ''}`}>
        {/* The page that matches the current URL appears here. Suspense shows "Loading…" while a page
            that downloads on first use is on its way; the boundary catches one that fails. */}
        {/* "You're offline" while there's no connection, then "Back online" */}
        <ConnectionBar tracker={tracker} />
        {!tracker && <AppBackLink />}
        <PageErrorBoundary resetKey={pathname}>
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </main>
      <Footer tracker={tracker} />
      {/* "New version ready", in the installed app after a deploy */}
      <UpdateBar />
    </div>
  )
}
