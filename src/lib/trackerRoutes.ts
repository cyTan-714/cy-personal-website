import type { IslandPlace } from './tracker'

// Where the tracker's pages are, for the frame around them (TrackerLayout), the navbar and the footer

export type TrackerTab = 'home' | 'history' | 'log' | 'weight' | 'more'

// What the frame offers the page inside it (useOutletContext): opening its start sheet, with only what you do
// at one place of the island if you say which
export type TrackerOutlet = { openStart: (place?: IslandPlace) => void }

// The tabs in their order, and the page each one opens. Log opens the session in progress instead,
// when there is one (see TrackerTabs).
export const TRACKER_TABS: readonly TrackerTab[] = ['home', 'history', 'log', 'weight', 'more']

export const TAB_PATHS: Record<TrackerTab, string> = {
  home: '/dashboard',
  history: '/dashboard/sessions',
  log: '/dashboard/log',
  weight: '/dashboard/weight',
  more: '/dashboard/more',
}

// "/dashboard/sessions/" counts the same as "/dashboard/sessions"
function clean(pathname: string) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
}

// The page itself, or a page under it: "/dashboard/sessions/12" is under "/dashboard/sessions"
function under(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`)
}

// The private tracker pages: the dashboard and everything under it
export function isTrackerPath(pathname: string) {
  return under(clean(pathname), '/dashboard')
}

// The screens you log a session on. On a phone they get the whole screen: no tab bar and no menu.
const FOCUS_PATHS = ['/dashboard/log/live', '/dashboard/log/past', '/dashboard/log/bouldering', '/dashboard/log/foot', '/dashboard/log/activity', '/dashboard/log/finish']

export function isFocusPath(pathname: string) {
  return FOCUS_PATHS.includes(clean(pathname))
}

// The pages More leads to, which keep the More tab lit
const MORE_PATHS = ['/dashboard/more', '/dashboard/workouts', '/dashboard/places', '/dashboard/settings', '/dashboard/stats']

// Which tab a page belongs to, so that tab is lit. Null for a page outside the tracker.
export function tabFor(pathname: string): TrackerTab | null {
  const path = clean(pathname)
  if (path === '/dashboard') return 'home'
  if (under(path, '/dashboard/sessions')) return 'history'
  if (under(path, '/dashboard/log')) return 'log'
  if (under(path, '/dashboard/weight')) return 'weight'
  if (MORE_PATHS.some((more) => under(path, more))) return 'more'
  return null
}
