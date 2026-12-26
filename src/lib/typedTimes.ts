import i18n from '../i18n'
import { secondsBetween } from './tracker'

// Reading the day, start time and length typed for a session added afterwards. Runs and hikes
// (readFoot) and the other sports (readActivity) share it.

export type TypedTimes = {
  date: string // like "2026-12-06"
  time: string // like "07:12"
  hours: string
  minutes: string
  // The exact start and end, from a GPX file or a saved session, until you change a time
  fileTimes: { startedAt: string; endedAt: string } | null
}

// The API takes sessions of up to a day
const MAX_HOURS = 24

// Reads a typed number with a dot or a comma: "6,21" and "6.21" are both 6.21. NaN when it isn't one.
export function readDecimal(text: string) {
  const clean = text.trim().replace(',', '.')
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : Number.NaN
}

// The part of the day a session started in, for the title it gives itself: "Morning run"
export function dayPart(time: string) {
  const hour = /^\d{2}:\d{2}/.test(time) ? Number(time.slice(0, 2)) : new Date().getHours()
  return hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : hour >= 17 && hour < 21 ? 'evening' : 'night'
}

// The start (in milliseconds) and the length in seconds, each null when it isn't right, and what's wrong
export function readTimes(typed: TypedTimes, now: number, tooLong: string) {
  const problems: string[] = []
  let start: number | null = null
  let seconds: number | null = null
  if (typed.fileTimes) {
    start = Date.parse(typed.fileTimes.startedAt)
    seconds = secondsBetween(typed.fileTimes.startedAt, typed.fileTimes.endedAt)
  } else {
    const startsAt = new Date(`${typed.date}T${typed.time}`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(typed.date) || !/^\d{2}:\d{2}(:\d{2})?$/.test(typed.time) || Number.isNaN(startsAt.getTime())) {
      problems.push(i18n.t('tracker.log.problems.noTime'))
    } else {
      start = startsAt.getTime()
    }
    const hoursText = typed.hours.trim()
    const minutesText = typed.minutes.trim()
    const hours = hoursText === '' ? 0 : Number(hoursText)
    const minutes = minutesText === '' ? 0 : Number(minutesText)
    if ((hoursText !== '' && !/^\d{1,2}$/.test(hoursText)) || (minutesText !== '' && !/^\d{1,4}$/.test(minutesText))) {
      problems.push(i18n.t('tracker.foot.problems.length'))
    } else if (hours * 60 + minutes < 1) {
      problems.push(i18n.t('tracker.foot.problems.noLength'))
    } else if (hours * 60 + minutes > MAX_HOURS * 60) {
      problems.push(tooLong)
    } else {
      seconds = (hours * 60 + minutes) * 60
    }
  }

  if (start !== null) {
    if (new Date(start).getFullYear() < 2020) problems.push(i18n.t('tracker.log.problems.tooEarly'))
    // A few minutes of slack, like the API, in case the phone's clock runs a little fast
    else if (start > now + 5 * 60_000) problems.push(i18n.t('tracker.log.problems.future'))
    else if (seconds !== null && start + seconds * 1000 > now + 5 * 60_000) problems.push(i18n.t('tracker.log.problems.endsLater'))
  }
  return { start, seconds, problems }
}
