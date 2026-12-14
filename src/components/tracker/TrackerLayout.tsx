import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { usePendingSession } from '../../hooks/usePendingSession'
import { syncPush } from '../../lib/push'
import { isFocusPath, tabFor } from '../../lib/trackerRoutes'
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
  // The sheet belongs to the page it was opened on (each visit to a page has its own key), so it's
  // gone once you go anywhere, like starting a session, without an effect to close it
  const [sheetFor, setSheetFor] = useState<string | null>(null)
  const sheetOpen = sheetFor === location.key
  const openSheet = () => setSheetFor(location.key)
  // Once per open of the app: tells the API about this phone's notifications again (lib/push.ts)
  useEffect(() => {
    void syncPush()
  }, [])

  // The pages come in the same download as this frame, so this only waits a moment. It's here so the
  // tabs stay put meanwhile, instead of the whole frame giving way to "Loading…" (see App.tsx).
  const page = (
    <Suspense fallback={<PageLoading />}>
      <Outlet />
    </Suspense>
  )

  if (isFocusPath(pathname)) return page

  // The start page (the Log tab) offers to continue or discard the session itself
  const showResume = pending !== null && active !== 'log'

  // On phones the bottom padding keeps the end of the page clear of the fixed bars
  return (
    <div
      className={
        showResume
          ? 'max-sm:pb-[calc(7.5rem+env(safe-area-inset-bottom))]'
          : 'max-sm:pb-[calc(3rem+env(safe-area-inset-bottom))]'
      }
    >
      <TabRow active={active} pending={pending} onStart={openSheet} />
      {showResume && <ResumeBar session={pending} />}
      {page}
      <TabBar active={active} pending={pending} onStart={openSheet} />
      {sheetOpen && <StartSheet onClose={() => setSheetFor(null)} />}
    </div>
  )
}
