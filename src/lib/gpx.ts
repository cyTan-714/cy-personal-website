import { phonePlatform } from './install'
import type { RoutePoint } from './tracker'

// Reads a GPX file in the browser, with its built-in XML reader (no package). GPX is the file
// Zepp, Strava, AllTrails and most watches export: a list of points, each with its place and usually
// its height and time. Only the points leave this phone: the device's name, heart rate and anything
// else in the file stay here.

// The API takes up to 100,000 points: almost 28 hours at one a second
export const MAX_POINTS = 100_000

// The same sums as the API (Data/SessionRoutes.cs), so the preview matches what gets saved: the
// distance along the Earth's surface, and height changes of 2 m or more as climbing (smaller ones are
// GPS wobble). Checked against a Zepp hike: 3.36 km and 349 m up, where Zepp says 3.35 km and 347 m.
const EARTH_RADIUS_M = 6_371_008.8
const CLIMB_STEP_M = 2

// Slower than this, or climbing more than CLIMB_PER_KM, looks like a hike
const HIKE_PACE_S_PER_KM = 600
const CLIMB_PER_KM = 40

export type GpxRoute = {
  points: RoutePoint[] // [latitude, longitude, height or null, seconds since the start or null]
  startedAt: string | null // the first point's time (UTC), or null when the file has no times
  endedAt: string | null
  distanceM: number
  climbM: number | null // null when the file has no heights
  guess: 'run' | 'hike' // from what the file calls it, or else from the pace and the climb
  thinnedFrom: number | null // a file with more points than the API takes keeps every few: how many it had
}

// What the file picker lists. iPhone and iPad turn this into their own file types, and have none for
// .gpx, so a GPX file from Zepp shows greyed out and can't be picked: there the picker lists every
// file, and readGpx says when the one picked isn't a GPX file. Undefined means no filter.
export function gpxAccept(): string | undefined {
  return phonePlatform() === 'ios' ? undefined : '.gpx,application/gpx+xml'
}

// Why a file can't be used, for its own message
export type GpxProblem = 'notGpx' | 'noRoute'

export class GpxError extends Error {
  readonly problem: GpxProblem
  constructor(problem: GpxProblem) {
    super(problem)
    this.problem = problem
  }
}

const radians = (degrees: number) => (degrees * Math.PI) / 180

// The haversine formula, in metres
export function distanceBetween(lat1: number, lon1: number, lat2: number, lon2: number) {
  const a = radians(lat1)
  const b = radians(lat2)
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(radians(lon2 - lon1) / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

// Every point's child element by its name, whatever namespace prefix the file uses
function child(element: Element, name: string) {
  for (const node of Array.from(element.children)) {
    if (node.localName === name) return node
  }
  return null
}

type RawPoint = { lat: number; lon: number; ele: number | null; time: number | null }

// The file's points in order: a recording's track points, or a drawn route's points when it has no track
function rawPoints(doc: Document): RawPoint[] {
  let elements = Array.from(doc.getElementsByTagNameNS('*', 'trkpt'))
  if (elements.length === 0) elements = Array.from(doc.getElementsByTagNameNS('*', 'rtept'))
  const points: RawPoint[] = []
  for (const element of elements) {
    const lat = Number(element.getAttribute('lat'))
    const lon = Number(element.getAttribute('lon'))
    if (!element.hasAttribute('lat') || !element.hasAttribute('lon') || !Number.isFinite(lat) || !Number.isFinite(lon)) continue
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) continue
    const eleText = child(element, 'ele')?.textContent?.trim()
    const ele = eleText ? Number(eleText) : Number.NaN
    const timeText = child(element, 'time')?.textContent?.trim()
    const time = timeText ? Date.parse(timeText) : Number.NaN
    points.push({ lat, lon, ele: Number.isFinite(ele) ? ele : null, time: Number.isFinite(time) ? time : null })
  }
  return points
}

// What the file calls the activity: Strava writes a type like "running" or "hiking", and Zepp ends the
// track's name with "Climbing" for a hike. Null when it doesn't say.
function namedType(doc: Document): 'run' | 'hike' | null {
  const words = [
    ...Array.from(doc.getElementsByTagNameNS('*', 'type')),
    ...Array.from(doc.getElementsByTagNameNS('*', 'name')),
  ]
    .map((element) => element.textContent?.toLowerCase() ?? '')
    .join(' ')
  // English, as most apps name them, and Chinese (徒步 hike, 健走 or 步行 walk, 登山 or 爬山 mountain climb,
  // 远足 outing; 跑 run, 慢跑 jog)
  if (/\bhik|\bwalk|climbing|\btrek|徒步|健走|步行|登山|爬山|远足/.test(words)) return 'hike'
  if (/\brun|\bjog|跑/.test(words)) return 'run'
  return null
}

// Reads a GPX file's text, or throws a GpxError saying why it can't be used
export function readGpx(text: string): GpxRoute {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0 || doc.documentElement.localName !== 'gpx') {
    throw new GpxError('notGpx')
  }

  let raw = rawPoints(doc)
  if (raw.length < 2) throw new GpxError('noRoute')

  // More points than the API takes: keep every few, evenly, always with the last one
  let thinnedFrom: number | null = null
  if (raw.length > MAX_POINTS) {
    thinnedFrom = raw.length
    const step = raw.length / (MAX_POINTS - 1)
    const kept = Array.from({ length: MAX_POINTS - 1 }, (_, index) => raw[Math.floor(index * step)])
    raw = [...kept, raw[raw.length - 1]]
  }

  // Heights and times are all or nothing, as the API wants: a file missing one on some points, or with
  // times that go backwards, is read as having none
  const hasHeights = raw.every((point) => point.ele !== null && point.ele >= -500 && point.ele <= 9000)
  const firstTime = raw[0].time
  const hasTimes =
    firstTime !== null &&
    raw.every((point, index) => point.time !== null && (index === 0 || point.time >= (raw[index - 1].time ?? 0))) &&
    (raw[raw.length - 1].time ?? 0) - firstTime <= 86_400_000

  const points: RoutePoint[] = raw.map((point) => [
    Math.round(point.lat * 1e6) / 1e6,
    Math.round(point.lon * 1e6) / 1e6,
    hasHeights ? Math.round((point.ele ?? 0) * 10) / 10 : null,
    hasTimes ? Math.round(((point.time ?? 0) - (firstTime ?? 0)) / 1000) : null,
  ])

  let distanceM = 0
  let climbM = 0
  let reference = points[0][2] ?? 0
  for (let index = 1; index < points.length; index++) {
    const [lat, lon, height] = points[index]
    distanceM += distanceBetween(points[index - 1][0], points[index - 1][1], lat, lon)
    if (height !== null) {
      if (height - reference >= CLIMB_STEP_M) {
        climbM += height - reference
        reference = height
      } else if (reference - height >= CLIMB_STEP_M) {
        reference = height
      }
    }
  }

  const startedAt = hasTimes ? new Date(firstTime ?? 0).toISOString() : null
  const endedAt = hasTimes ? new Date(raw[raw.length - 1].time ?? 0).toISOString() : null
  const seconds = hasTimes ? (points[points.length - 1][3] ?? 0) : 0
  const km = distanceM / 1000
  const slow = seconds > 0 && km > 0 && seconds / km >= HIKE_PACE_S_PER_KM
  const steep = hasHeights && km > 0 && climbM / km >= CLIMB_PER_KM

  return {
    points,
    startedAt,
    endedAt,
    distanceM: Math.round(distanceM),
    climbM: hasHeights ? Math.round(climbM) : null,
    guess: namedType(doc) ?? (slow || steep ? 'hike' : 'run'),
    thinnedFrom,
  }
}
