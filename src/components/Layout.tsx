import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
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
export default function Layout() {
  const { pathname } = useLocation()
  const tracker = isTrackerPath(pathname)

  // The icon iPhone uses when you add the page to your Home Screen: the dumbbell on tracker pages
  useEffect(() => setTouchIcon(tracker), [tracker])

  // The env() paddings keep the page clear of a phone's notch when it's turned sideways
  // (index.html's viewport-fit=cover lets the page use the whole screen)
  return (
    <div
      className={`relative flex min-h-screen flex-col bg-slate-50 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-slate-700 dark:bg-slate-950 dark:text-slate-300 ${tracker ? 'phone-page desk-page' : ''}`}
    >
      {/* Decoration: a dot pattern behind the top of every page, fading out downwards. Tracker pages
          have the accent glowing there on phones (phone-page in index.css) and a warm page from 640px
          (desk-page) instead. */}
      <div
        aria-hidden="true"
        className={`dot-grid pointer-events-none absolute inset-x-0 top-0 h-[28rem] [mask-image:linear-gradient(to_bottom,black,transparent)] ${tracker ? 'hidden' : ''}`}
      />
      <ScrollToTop />
      <VisitTracker />
      <Navbar />
      {/* relative lifts the page above the dot pattern */}
      <main className={`relative mx-auto w-full max-w-5xl flex-1 px-6 py-12 ${tracker ? 'desk-main max-sm:px-4 max-sm:pt-6' : ''}`}>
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
      <Footer hideOnPhones={tracker} />
      {/* "New version ready", in the installed app after a deploy */}
      <UpdateBar />
    </div>
  )
}
