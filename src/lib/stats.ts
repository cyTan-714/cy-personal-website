// What GET /api/stats sends back (StatsResponse in the API's StatsEndpoints.cs).
// Dates are days in Malaysian time, written like "2026-12-03".
export type DayCount = {
  date: string
  visits: number
  pageViews: number
}

// One of the latest visits: when it started (UTC), its first page, the website it came from, and
// the visitor's shortened IP address, like "203.0.113.0". The API deletes the IP after 60 days,
// and it's null from then on.
export type RecentVisit = {
  at: string
  path: string
  referrer: string | null
  shortenedIp: string | null
}

export type VisitStats = {
  days: number
  from: string
  to: string
  visits: number
  pageViews: number
  daily: DayCount[]
  topPages: { path: string; views: number }[]
  referrers: { site: string; visits: number }[]
  clicks: { name: string; count: number }[]
  recentVisits: RecentVisit[] // newest first
}

// Turns "2026-12-03" into a Date, for showing it. new Date("2026-12-03") would mean
// midnight in London, which is still the day before in places west of it.
export function parseDay(day: string) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}
