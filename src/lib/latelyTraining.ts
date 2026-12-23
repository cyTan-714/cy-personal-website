import type { PublicTracker } from './publicTracker'
import type { SessionType } from './tracker'

// The homepage's "Lately in training" tile, worked out from GET /api/public/tracker: the streak,
// this week against the weekly target, the last 12 weeks as a small grid and the latest shared session.
// Only types come from publicTracker.ts and tracker.ts, so none of the tracker's code
// ends up in the homepage's download.

export const GRID_WEEKS = 12

// How busy a day was, for its square: -1 still to come this week, 0 rest, then 1 to 3
export type DayLevel = -1 | 0 | 1 | 2 | 3

export type LastSession = {
  title: string
  type: SessionType
  daysAgo: number
  volumeKg: number
  sends: number
  distanceM: number // a run's, a hike's or another sport's, 0 without one
  minutes?: number // how long it was (missing from a summary kept from before other sports)
  hasRecord: boolean
}

export type TrainingSummary = {
  streakWeeks: number
  thisWeek: number // sessions so far this week (Monday to Sunday)
  target: number
  weeks: DayLevel[][] // GRID_WEEKS columns, oldest first, each Monday to Sunday
  sessions: number // in those weeks
  last: LastSession | null
}

// A 'YYYY-MM-DD' day moved by some days, worked out in UTC so a clock change never skips a day
function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

// Sessions without a length still count as a light day
function level(minutes: number, sessions: number): DayLevel {
  if (sessions === 0) return 0
  if (minutes >= 100) return 3
  if (minutes >= 60) return 2
  return 1
}

export function summarize(page: PublicTracker): TrainingSummary {
  const today = page.today // already the day in Malaysia, where the log is kept
  const byDay = new Map(page.activity.days.map((day) => [day.date, day]))
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7 // Monday 0 … Sunday 6
  const thisMonday = addDays(today, -weekday)
  const firstMonday = addDays(thisMonday, -(GRID_WEEKS - 1) * 7)

  let sessions = 0
  const weeks: DayLevel[][] = []
  for (let week = 0; week < GRID_WEEKS; week++) {
    const days: DayLevel[] = []
    for (let d = 0; d < 7; d++) {
      const date = addDays(firstMonday, week * 7 + d)
      const entry = byDay.get(date)
      sessions += entry?.sessions ?? 0
      days.push(date > today ? -1 : level(entry?.minutes ?? 0, entry?.sessions ?? 0))
    }
    weeks.push(days)
  }

  let thisWeek = 0
  for (let d = 0; d <= weekday; d++) thisWeek += byDay.get(addDays(thisMonday, d))?.sessions ?? 0

  const latest = page.feed.sessions[0]
  const last: LastSession | null = latest
    ? {
        title: latest.title,
        type: latest.type,
        daysAgo: Math.max(0, daysBetween(malaysiaDay(latest.startedAt), today)),
        volumeKg: latest.volumeKg,
        sends: latest.sends,
        distanceM: latest.distanceM ?? 0,
        minutes: latest.endedAt ? Math.round((Date.parse(latest.endedAt) - Date.parse(latest.startedAt)) / 60_000) : 0,
        hasRecord:
          (latest.recordCount ?? 0) > 0 || latest.records.length > 0 || latest.climbRecord !== null || (latest.onFootRecords?.length ?? 0) > 0 || (latest.activityRecords?.length ?? 0) > 0,
      }
    : null

  return { streakWeeks: page.streak.weeks, thisWeek, target: page.weeklyTarget, weeks, sessions, last }
}

// The day a moment fell on in Malaysia, as 'YYYY-MM-DD' (en-CA writes dates that way)
const malaysiaDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' })

// The summary is kept for the visit (sessionStorage), so coming back to the homepage shows it at once
// instead of asking the server again. Ten minutes is fresh enough for a training log.
const CACHE_KEY = 'cy-lately-training'
const CACHE_MINUTES = 10

export function readCachedSummary(): TrainingSummary | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; summary: TrainingSummary } | null
    return saved && Date.now() - saved.at < CACHE_MINUTES * 60_000 ? saved.summary : null
  } catch {
    return null // storage blocked or an old shape: just ask the server
  }
}

export function cacheSummary(summary: TrainingSummary) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), summary }))
  } catch {
    // Storage can be blocked (some private windows); the tile still works, it just asks again next time
  }
}
