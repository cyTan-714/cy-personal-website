import { API_URL } from './api'

// The clicks worth counting. The API accepts the same names (StatsEndpoints.cs in the API repo).
export const CLICK_EVENTS = ['resume_download', 'email_click', 'email_copy', 'github_click', 'linkedin_click', 'api_ping'] as const

export type ClickEvent = (typeof CLICK_EVENTS)[number]

type VisitEvent = {
  name: 'page_view' | ClickEvent
  path: string
  referrer?: string
  landing?: boolean
}

// Private pages aren't part of the visitor stats: signing in, and everything under /dashboard
function isPrivate(path: string) {
  return path === '/sign-in' || path === '/sign-up' || path === '/dashboard' || path.startsWith('/dashboard/')
}

// Sends one event to the API in the background
function send(event: VisitEvent) {
  // Test tools and automated browsers announce themselves here. They aren't visitors.
  if (navigator.webdriver || isPrivate(event.path)) {
    return
  }
  try {
    // sendBeacon hands the request to the browser, which sends it in the background,
    // even if the page is closing. The page never waits for it. A string goes as
    // plain text, which needs no CORS preflight (see StatsEndpoints.cs).
    navigator.sendBeacon(`${API_URL}/api/events`, JSON.stringify(event))
  } catch {
    // Counting visits must never break the site
  }
}

// The website the visitor came from, like "linkedin.com", when the browser says.
// Only the name, never the full address, and never this site itself.
function referrerSite() {
  try {
    const site = new URL(document.referrer).hostname
    if (site && site !== window.location.hostname) {
      return site
    }
  } catch {
    // No referrer: typed in, a bookmark, or an app that hides where it came from
  }
  return undefined
}

// The last path seen. React runs effects twice while you're developing (to help catch
// bugs), and this stops that from counting the same page twice in a row.
let lastPath: string | null = null
// Whether this visit's first page has been counted yet
let visitStarted = false

// Counts a page view. The first one since the site opened is the start of a visit,
// and only that one carries the referrer.
export function trackPageView(path: string) {
  if (path === lastPath) {
    return
  }
  lastPath = path
  if (isPrivate(path)) {
    return
  }
  const landing = !visitStarted
  visitStarted = true
  send({ name: 'page_view', path, landing, referrer: landing ? referrerSite() : undefined })
}

// Counts a click, like downloading the resume, with the page it happened on
export function track(name: ClickEvent) {
  send({ name, path: window.location.pathname })
}

// Which click a link counts as, from where it points. Null for other links.
export function linkEvent(href: string): ClickEvent | null {
  if (href.startsWith('mailto:')) {
    return 'email_click'
  }
  try {
    const { hostname, pathname } = new URL(href)
    if (hostname === 'github.com' || hostname.endsWith('.github.com')) return 'github_click'
    if (hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com')) return 'linkedin_click'
    if (pathname.endsWith('.pdf')) return 'resume_download'
  } catch {
    // Not a web address
  }
  return null
}
