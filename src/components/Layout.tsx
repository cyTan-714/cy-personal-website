import { Outlet } from 'react-router'
import Footer from './Footer'
import Navbar from './Navbar'
import ScrollToTop from './ScrollToTop'
import VisitTracker from './VisitTracker'

// The frame shared by every page: menu on top, footer at the bottom,
// and the current page in between.
export default function Layout() {
  return (
    <div className="relative flex min-h-screen flex-col bg-slate-50 text-slate-700 dark:bg-slate-950 dark:text-slate-300">
      {/* Decoration: a dot pattern behind the top of every page, fading out downwards */}
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute inset-x-0 top-0 h-[28rem] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <ScrollToTop />
      <VisitTracker />
      <Navbar />
      {/* relative lifts the page above the dot pattern */}
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        {/* The page that matches the current URL appears here */}
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
