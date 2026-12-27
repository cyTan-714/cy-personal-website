import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useIsPhone } from '../../hooks/useIsPhone'
import { usePendingSession } from '../../hooks/usePendingSession'
import { syncPush } from '../../lib/push'
import type { IslandPlace } from '../../lib/tracker'
import { isFocusPath, tabFor, type TrackerOutlet } from '../../lib/trackerRoutes'
import PageLoading from '../PageLoading'
import ResumeBar from './ResumeBar'
import StartSheet from './StartSheet'
import { TabBar, TabRow } from './TrackerTabs'

// The frame around every private tracker page (App.tsx wraps the /dashboard routes in it, a bit like
// a Blade layout shared by a group of routes): the tabs, and the resume bar while a session is in
// progress on this device, and the start sheet the Log tab opens. The screens you log a session on
// get no frame, so nothing gets in the way mid-set (focus mode; the navbar also hides itself there on
// phones).
export default function TrackerLayout() {
  const location = useLocation()
  const { pathname } = location
  const pending = usePendingSession()
  const active = tabFor(pathname)
  const phone = useIsPhone()
  // The sheet belongs to the page it was opened on (each visit to a page has its own key), so it's
  // gone once you go anywhere, like starting a session, without an effect to close it
  const [sheet, setSheet] = useState<{ page: string; place?: IslandPlace } | null>(null)
  const sheetOpen = sheet !== null && sheet.page === location.key
  const openSheet = () => setSheet({ page: location.key })
  // Home's island opens it for one of its places
  const outlet: TrackerOutlet = { openStart: (place) => setSheet({ page: location.key, place }) }
  // Once per open of the app: tells the API about this phone's notifications again (lib/push.ts)
  useEffect(() => {
    void syncPush()
  }, [])

  // The pages come in the same download as this frame, so this only waits a moment. It's here so the
  // tabs stay put meanwhile, instead of the whole frame giving way to "Loading…" (see App.tsx).
  const page = (
    <Suspense fallback={<PageLoading />}>
      <Outlet context={outlet} />
    </Suspense>
  )

  if (isFocusPath(pathname)) return page

  // The start page (the Log tab) offers to continue or discard the session itself, and on phones Home's
  // island card offers to continue it (Part 135)
  const showResume = pending !== null && active !== 'log' && !(phone && active === 'home')

  // On phones the bottom padding keeps the end of the page clear of the fixed bars (phone-pad in
  // index.css: a little more in dark mode, where the tab bar floats)
  return (
    <div className={showResume ? 'phone-pad-resume' : 'phone-pad'}>
      <TabRow active={active} pending={pending} onStart={openSheet} />
      {showResume && <ResumeBar session={pending} />}
      {page}
      <TabBar active={active} pending={pending} onStart={openSheet} />
      {sheetOpen && <StartSheet place={sheet.place} onClose={() => setSheet(null)} />}
    </div>
  )
}
