import { pastTimesOf, type PendingFoot } from './pendingSession'

// The runs and hikes guide: pop-ups that point at the real buttons (Coachmark draws them). Five steps
// on Add a run or hike, for a member who has none yet, walked through with a sample hike when there's
// no file yet, and one last tip on the first route you open, about what others see. Like the tracker
// tour, what you've seen is kept on this browser only, so the API needs nothing new.

// The steps, in order. Adding by hand has no file to pick, and nor does a file that's read already.
export type GuideStep = 'how' | 'file' | 'type' | 'review' | 'zones'

export function guideSteps(how: 'file' | 'hand', fileRead = false): GuideStep[] {
  return how === 'file' && !fileRead ? ['how', 'file', 'type', 'review', 'zones'] : ['how', 'type', 'review', 'zones']
}

// A made-up hike the guide shows from Run or hike on when you haven't brought in a file, so you can go
// all the way through without one. It's only drawn on screen: never kept on this device or sent. The
// route is a made-up loop, drawn only as an outline.
export function sampleFoot(now: number): PendingFoot {
  const endedAt = new Date(now - 24 * 60 * 60 * 1000)
  const startedAt = new Date(endedAt.getTime() - 125 * 60 * 1000)
  const count = 120
  const route: PendingFoot['route'] = Array.from({ length: count + 1 }, (_, index) => {
    const turn = (2 * Math.PI * index) / count
    const lat = 0.012 * Math.sin(turn) + 0.003 * Math.sin(3 * turn)
    const lon = 0.012 * (1 - Math.cos(turn))
    return [Number(lat.toFixed(6)), Number(lon.toFixed(6)), Math.round(120 + 170 * Math.sin(Math.PI * (index / count))), Math.round((index / count) * 7500)]
  })
  const times = pastTimesOf(startedAt.toISOString(), endedAt.toISOString())
  return {
    how: 'file',
    date: times.date,
    time: times.time,
    hours: '2',
    minutes: '5',
    distance: '6.21',
    climb: '412',
    fromRoute: true,
    route,
    fileName: 'sample-hike.gpx',
    fileTimes: { startedAt: startedAt.toISOString(), endedAt: endedAt.toISOString() },
  }
}

// started: you're new to runs and hikes (or asked to see it again), so the steps show
// over: skipped, finished, or you had a run or hike already, so they don't
// seen: the steps you've moved on from
// tipSeen: the last tip (See what others see) has shown. It doesn't depend on the steps.
export type GuideState = { started: boolean; over: boolean; seen: GuideStep[]; tipSeen: boolean }

const KEY = 'cy-foot-guide'
const FRESH: GuideState = { started: false, over: false, seen: [], tipSeen: false }
// If this browser can't keep it (some private modes block localStorage), nothing shows: better to
// miss the guide than to see it on every visit
const NOWHERE: GuideState = { started: false, over: true, seen: [], tipSeen: true }

export function loadGuide(): GuideState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return FRESH
    const saved = JSON.parse(raw) as Partial<GuideState>
    return {
      started: saved.started === true,
      over: saved.over === true,
      seen: Array.isArray(saved.seen) ? saved.seen.filter(isStep) : [],
      tipSeen: saved.tipSeen === true,
    }
  } catch {
    return NOWHERE
  }
}

export function saveGuide(state: GuideState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Nowhere to keep it: the guide may show again next visit, which is harmless
  }
}

function isStep(value: unknown): value is GuideStep {
  return value === 'how' || value === 'file' || value === 'type' || value === 'review' || value === 'zones'
}
