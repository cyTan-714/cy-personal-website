import { toPicture } from './camera'
import { mix, turned, type PipMove } from './move'

// Home's loading screen: Pip squats a barbell on a lifting platform. RepCard keeps the same beat.

// One rep takes this long: a slow way down, a little bounce, a quick push up, a breath at the top
export const REP_MS = 2800
// The rep is counted when Pip is back up: this far into it
export const REP_DONE_AT = 0.8
const HEADING = 0.5

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
// How far down Pip is at a point of the rep (0 to 1): 0 standing, 1 at the bottom
function squatAt(u: number) {
  if (u < 0.42) return 0.92 * easeInOut(u / 0.42)
  if (u < 0.48) return 0.92 + 0.08 * easeOut((u - 0.42) / 0.06)
  if (u < 0.54) return 1 - 0.05 * easeInOut((u - 0.48) / 0.06)
  if (u < 0.8) return 0.95 * (1 - easeOut((u - 0.54) / 0.26))
  return 0
}

export const squatMove: PipMove = {
  still: '/images/pip/squat.webp',
  stillAt: 0,
  pose: (ms) => {
    const u = (ms % REP_MS) / REP_MS
    const down = squatAt(u)
    const breath = u > REP_DONE_AT ? Math.sin(((u - REP_DONE_AT) / (1 - REP_DONE_AT)) * Math.PI) : 0
    const squash = 1 - 0.24 * down + 0.02 * breath
    const pushing = u > 0.47 && u < 0.79
    return {
      heading: HEADING,
      squash,
      lean: 0.12 * down,
      nod: -0.1 * down,
      closed: pushing || (u > 0.9 && u < 0.94),
      blush: mix(0.6, 1, down),
      leftHand: [0.66, 1.03 * squash, -0.24],
      rightHand: [-0.66, 1.03 * squash, -0.24],
      leftOut: [0.5, -1, 0.3],
      rightOut: [-0.5, -1, 0.3],
      prop: 'barbell',
      mat: 'platform',
    }
  },
  // a drop of sweat flies off once the rep is done
  extras: (page, ms, _dark, size) => {
    const k = ((ms % REP_MS) / REP_MS - REP_DONE_AT) / (1 - REP_DONE_AT)
    if (k <= 0) return
    const [x, y] = toPicture(turned([0.5 + k * 0.35, 1.85 + k * 0.25 - k * k * 0.3, 0.3], HEADING), size)
    const r = size * 0.014
    page.globalAlpha = 1 - k
    page.fillStyle = '#5cc4f5'
    page.beginPath()
    page.moveTo(x, y - r * 2.1)
    page.quadraticCurveTo(x + r * 1.5, y - r * 0.2, x + r * 0.9, y + r * 0.5)
    page.arc(x, y + r * 0.35, r, 0.15, Math.PI - 0.15)
    page.quadraticCurveTo(x - r * 1.5, y - r * 0.2, x, y - r * 2.1)
    page.fill()
    page.globalAlpha = 1
  },
}
