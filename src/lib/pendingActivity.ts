import i18n from '../i18n'
import {
  MAX_ACTIVITY_NAME,
  gamesWon,
  poolLength,
  type ActivityDetails,
  type ActivityIcon,
  type BadmintonFormat,
  type Effort,
  type MuayThaiWork,
  type OwnActivity,
  type RidePlace,
  type Sport,
  type SwimPlace,
  type SwimStroke,
  type YogaFocus,
  type YogaStyle,
} from './activities'
import { localDay } from './tracker'
import { dayPart, readDecimal, readTimes, type TypedTimes } from './typedTimes'

// A session of another sport as you typed it. Like a run's, everything typed stays text until it's
// checked by readActivity, so "12." isn't cut short. Every sport's fields are here, and only the
// chosen sport's are read, a bit like one form request with rules per type.
export type PendingActivity = TypedTimes & {
  sport: Sport
  effort: Effort | null
  // Swimming in open water (in metres), cycling and your own (in km). A pool swim's comes from its laps.
  distance: string
  climb: string // cycling outdoors, in metres
  // Badminton
  format: BadmintonFormat
  games: { you: string; them: string }[] // a game with neither score is left out
  // Swimming
  pool: SwimPlace
  laps: string
  stroke: SwimStroke | null
  // Muay Thai
  work: MuayThaiWork[]
  rounds: string
  roundMinutes: string
  // Cycling
  ride: RidePlace
  // Yoga
  style: YogaStyle | null
  focus: YogaFocus[]
  // Your own activity: the one you picked, or null for a new one, which gets this name and icon. A new
  // one joins your list when the session is saved (LogFinish).
  own: OwnActivity | null
  newName: string
  newIcon: ActivityIcon
}

// An empty form for a sport, or for one of your own activities. The first choice is made for you where
// there has to be one, except where a guess would be wrong more often than right.
export function emptyActivity(sport: Sport, own: OwnActivity | null = null): PendingActivity {
  return {
    sport,
    date: localDay(new Date()),
    time: '',
    hours: '',
    minutes: '',
    fileTimes: null,
    effort: null,
    distance: '',
    climb: '',
    format: 'doubles',
    games: [{ you: '', them: '' }],
    pool: 'pool25',
    laps: '',
    stroke: null,
    work: [],
    rounds: '',
    roundMinutes: '3',
    ride: 'outdoors',
    style: null,
    focus: [],
    own,
    newName: '',
    newIcon: 'star',
  }
}

// The title a session gives itself until you type your own: "Evening badminton", "Morning swim", or
// just the name of your own activity
export function activityTitle(activity: PendingActivity) {
  if (activity.sport === 'other') return activity.own?.name ?? activity.newName.trim()
  return i18n.t(`tracker.activity.titles.${dayPart(activity.time)}`, { context: activity.sport })
}

export type ReadActivity = {
  startedAt: string
  endedAt: string
  distanceM: number | null
  elevationGainM: number | null
  details: ActivityDetails | null
}

// A typed whole number: null when it's empty, NaN when it isn't one
function readWhole(text: string) {
  const clean = text.trim()
  if (clean === '') return null
  return /^\d{1,5}$/.test(clean) ? Number(clean) : Number.NaN
}

const outside = (value: number | null, min: number, max: number) => value !== null && !(value >= min && value <= max)

// The most the API takes for each sport's distance, and the speed above which it must be a typo.
// Your own activity could be anything, so it has no top speed.
const DISTANCE_LIMITS: Partial<Record<Sport, { km: number; kmh: number | null }>> = {
  swimming: { km: 100, kmh: 10 },
  cycling: { km: 500, kmh: 80 },
  other: { km: 500, kmh: null },
}

// How far it was in metres: a pool swim's laps times the pool, or what you typed. Null when there's
// nothing to go by, NaN when what you typed isn't a number.
export function activityDistance(activity: PendingActivity) {
  if (activity.sport === 'swimming') {
    const length = poolLength(activity.pool)
    if (length !== null) {
      const laps = readWhole(activity.laps)
      return laps === null || outside(laps, 1, 1000) ? null : laps * length
    }
    return activity.distance.trim() === '' ? null : Math.round(readDecimal(activity.distance))
  }
  if (activity.sport !== 'cycling' && activity.sport !== 'other') return null
  return activity.distance.trim() === '' ? null : Math.round(readDecimal(activity.distance) * 1000)
}

// The session's start, end, distance and details, or what's wrong with them, with the API's limits
// (Endpoints/ActivityRules.cs)
export function readActivity(activity: PendingActivity, now: number): { ok: true; value: ReadActivity } | { ok: false; problems: string[] } {
  const { sport } = activity
  const problems: string[] = []
  let details: ActivityDetails | null = null
  let climb: number | null = null

  if (sport === 'badminton') {
    const typed = activity.games.filter((game) => game.you.trim() !== '' || game.them.trim() !== '')
    const games = typed.map((game) => ({ you: readWhole(game.you) ?? Number.NaN, them: readWhole(game.them) ?? Number.NaN }))
    if (games.some((game) => outside(game.you, 0, 99) || outside(game.them, 0, 99))) problems.push(i18n.t('tracker.activity.problems.score'))
    details = { format: activity.format, games: games.length > 0 ? games : null }
  } else if (sport === 'swimming') {
    const inPool = activity.pool !== 'openWater'
    const laps = inPool ? readWhole(activity.laps) : null
    if (outside(laps, 1, 1000)) problems.push(i18n.t('tracker.activity.problems.laps'))
    details = { pool: activity.pool, laps, stroke: activity.stroke }
  } else if (sport === 'muayThai') {
    const rounds = readWhole(activity.rounds)
    const roundMinutes = rounds === null ? null : readWhole(activity.roundMinutes)
    if (activity.work.length === 0) problems.push(i18n.t('tracker.activity.problems.work'))
    if (outside(rounds, 1, 50)) problems.push(i18n.t('tracker.activity.problems.rounds'))
    if (outside(roundMinutes, 1, 30)) problems.push(i18n.t('tracker.activity.problems.roundMinutes'))
    details = { work: activity.work, rounds, roundMinutes }
  } else if (sport === 'cycling') {
    climb = activity.ride === 'outdoors' ? readWhole(activity.climb) : null
    if (outside(climb, 0, 10_000)) problems.push(i18n.t('tracker.foot.problems.climb'))
    details = { ride: activity.ride }
  } else if (sport === 'yoga') {
    if (activity.style === null) problems.push(i18n.t('tracker.activity.problems.style'))
    details = { style: activity.style, focus: activity.focus.length > 0 ? activity.focus : null }
  } else if (activity.own === null && (activity.newName.trim() === '' || activity.newName.trim().length > MAX_ACTIVITY_NAME)) {
    problems.push(i18n.t('tracker.activity.problems.name'))
  }

  const times = readTimes(activity, now, i18n.t('tracker.activity.problems.tooLong'))
  problems.push(...times.problems)

  const distanceM = activityDistance(activity)
  const limits = DISTANCE_LIMITS[sport]
  if (distanceM !== null && limits) {
    if (outside(distanceM, 10, limits.km * 1000)) {
      problems.push(
        sport === 'swimming'
          ? i18n.t('tracker.activity.problems.swimDistance')
          : i18n.t('tracker.activity.problems.distance', { max: limits.km }),
      )
    } else if (limits.kmh !== null && times.seconds !== null && times.seconds > 0 && distanceM / 1000 / (times.seconds / 3600) > limits.kmh) {
      problems.push(i18n.t('tracker.activity.problems.tooFast', { max: limits.kmh }))
    }
  }

  if (problems.length > 0 || times.start === null || times.seconds === null) return { ok: false, problems }
  return {
    ok: true,
    value: {
      startedAt: new Date(times.start).toISOString(),
      endedAt: new Date(times.start + times.seconds * 1000).toISOString(),
      distanceM,
      elevationGainM: climb,
      details,
    },
  }
}

// What the park's scoreboard says while you type (Part 182): the result as numbers with their units, the line under it,
// and whether there's anything to show yet. Nothing here is checked; that's readActivity's job.
export type ScoreLine = { parts: { value: string; unit?: string }[]; line: string; known: boolean }

export function scoreLine(activity: PendingActivity): ScoreLine {
  const number = (value: number, digits = 0) => value.toLocaleString(i18n.language, { maximumFractionDigits: digits })
  const typed = readWhole(activity.hours) || 0
  const total = Math.min(typed * 60 + (readWhole(activity.minutes) || 0), 99 * 60)
  const hours = Math.floor(total / 60)
  const hourPart = { value: number(hours), unit: i18n.t('tracker.foot.hoursUnit') }
  const minutePart = { value: number(total % 60), unit: i18n.t('tracker.log.min') }
  const time = hours === 0 ? [minutePart] : total % 60 === 0 ? [hourPart] : [hourPart, minutePart]
  const timeLine = total > 0 ? time.map((part) => `${part.value} ${part.unit}`).join(' ') : ''
  const hint = i18n.t('tracker.activity.boardHint')
  const result = (parts: ScoreLine['parts']) => ({ parts, line: timeLine, known: true })

  if (activity.sport === 'badminton') {
    const games = activity.games.filter((game) => game.you !== '' && game.them !== '').map((game) => ({ you: Number(game.you), them: Number(game.them) }))
    const won = gamesWon(games)
    const lost = games.filter((game) => game.them > game.you).length
    if (games.length > 0) return result([{ value: `${won} : ${lost}` }])
    return { parts: [{ value: '0 : 0' }], line: timeLine || hint, known: total > 0 }
  }
  if (activity.sport === 'muayThai') {
    const rounds = readWhole(activity.rounds)
    const each = readWhole(activity.roundMinutes)
    if (rounds && each) return result([{ value: `${number(rounds)} × ${number(each)}`, unit: i18n.t('tracker.log.min') }])
  }
  const far = activityDistance(activity)
  const inMetres = activity.sport === 'swimming'
  if (far) return result([inMetres ? { value: number(far), unit: i18n.t('tracker.foot.metresUnit') } : { value: number(far / 1000, 2), unit: i18n.t('tracker.foot.kmUnit') }])
  const style = activity.sport === 'yoga' && activity.style ? i18n.t(`tracker.activity.styles.${activity.style}`) : ''
  // Only how long it was: yoga with its style under it, or a swim whose laps you didn't count
  if (total > 0) return { parts: time, line: style || (activity.sport === 'yoga' ? '' : i18n.t('tracker.activity.boardTime')), known: true }
  return { parts: time, line: style || hint, known: false }
}
