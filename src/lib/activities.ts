import { apiFetch } from './api'
import type { SessionType } from './tracker'

// ----- Other sports -----
//
// Sessions of type "activity": five sports, each with details of its own, and the activities you added
// yourself. The words here are the API's (Data/Activities.cs). A new sport needs a word in SPORTS, its
// details below, an icon (lib/sportIcons), a form (components/tracker/activity) and its texts.

export const SPORTS = ['badminton', 'swimming', 'muayThai', 'cycling', 'yoga', 'other'] as const
export type Sport = (typeof SPORTS)[number]

export const EFFORTS = ['easy', 'moderate', 'hard'] as const
export type Effort = (typeof EFFORTS)[number]

export const BADMINTON_FORMATS = ['singles', 'doubles', 'mixed'] as const
export type BadmintonFormat = (typeof BADMINTON_FORMATS)[number]

export const SWIM_PLACES = ['pool25', 'pool50', 'openWater'] as const
export type SwimPlace = (typeof SWIM_PLACES)[number]

export const SWIM_STROKES = ['freestyle', 'breaststroke', 'backstroke', 'butterfly', 'mixed'] as const
export type SwimStroke = (typeof SWIM_STROKES)[number]

export const MUAY_THAI_WORK = ['pads', 'heavyBag', 'drills', 'clinch', 'sparring', 'conditioning'] as const
export type MuayThaiWork = (typeof MUAY_THAI_WORK)[number]

export const RIDE_PLACES = ['outdoors', 'indoor'] as const
export type RidePlace = (typeof RIDE_PLACES)[number]

export const YOGA_STYLES = ['hatha', 'vinyasa', 'yin', 'power', 'restorative'] as const
export type YogaStyle = (typeof YOGA_STYLES)[number]

export const YOGA_FOCUS = ['hips', 'hamstrings', 'back', 'shoulders', 'core', 'balance'] as const
export type YogaFocus = (typeof YOGA_FOCUS)[number]

// The pictures an activity of your own can have
export const ACTIVITY_ICONS = ['ball', 'racket', 'person', 'water', 'timer', 'star'] as const
export type ActivityIcon = (typeof ACTIVITY_ICONS)[number]

export type GameScore = { you: number; them: number }

// What each sport records besides the time, length and effort: each one fills in only its own lines.
// Numbers you may not have counted (games, laps, rounds) can be missing.
export type ActivityDetails = {
  format?: BadmintonFormat | null
  games?: GameScore[] | null
  pool?: SwimPlace | null
  laps?: number | null // a lap is one length of the pool
  stroke?: SwimStroke | null
  work?: MuayThaiWork[] | null
  rounds?: number | null
  roundMinutes?: number | null
  ride?: RidePlace | null
  style?: YogaStyle | null
  focus?: YogaFocus[] | null
}

// An activity you added because the list doesn't have it, such as "Pickleball"
export type OwnActivity = {
  id: number
  name: string
  icon: ActivityIcon
}

// The parts of a saved session that only another sport has (all missing or null for the other kinds,
// and missing from an API from before Part 127). Effort and details are null when you may only see
// the session's summary.
export type ActivityParts = {
  sport?: Sport | null
  ownActivity?: OwnActivity | null
  effort?: Effort | null
  details?: ActivityDetails | null
  // On an "I trained today", what you said you did; sport and ownActivity then say which one. Null when
  // you didn't say, and missing from an API from before Part 132.
  trainedAs?: SessionType | null
}

// The API's limits
export const MAX_ACTIVITY_NAME = 40
export const MAX_GAMES = 20

// Your own activities, A to Z
export const getOwnActivities = () => apiFetch<OwnActivity[]>('/api/activities')

// Adding one you have already answers 409, with its id as activityId
export const addOwnActivity = (activity: { name: string; icon: ActivityIcon }) =>
  apiFetch<OwnActivity>('/api/activities', { method: 'POST', body: activity })

// Rename one, or change its icon. Sessions logged with it follow. A name another one has answers 409.
export const updateOwnActivity = (id: number, activity: { name: string; icon: ActivityIcon }) =>
  apiFetch<OwnActivity>(`/api/activities/${id}`, { method: 'PUT', body: activity })

// Take one off your list. Its sessions stay and keep its name, and adding the name again brings it back.
export const removeOwnActivity = (id: number) => apiFetch<void>(`/api/activities/${id}`, { method: 'DELETE' })

// A pool's length in metres, or null for open water
export function poolLength(pool: SwimPlace) {
  return pool === 'pool25' ? 25 : pool === 'pool50' ? 50 : null
}

// How many of the games you won, from their scores
export function gamesWon(games: GameScore[]) {
  return games.filter((game) => game.you > game.them).length
}
