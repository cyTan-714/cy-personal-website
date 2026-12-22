import { toPicture } from './camera'
import { blinking, ease, mirror, mix, mix3, turned, type PipMove } from './move'
import type { Vec3 } from './pip3d'

// Body weight's loading screen: Pip hops onto a bathroom scale, the reading races while it weighs, then
// settles on 23.4 kg and Pip does a happy little bounce before hopping off again.

// One hop on and off takes this long
export const SCALE_LOOP_MS = 5200
// While the scale reads, and once it has settled (in ms into the loop)
const READ_FROM = 1320
const SETTLED_FROM = 2880
const OFF_FROM = 4080
// Pip's weight. A penguin chick, so not a real member's number.
export const PIP_WEIGHT = '23.4'

const HEADING = 0.32
const VIEW = 1.5 // seen from a little further away, so the hop fits
const ON: Vec3 = [0, 0.15, 0]
const BEHIND: Vec3 = [-0.3, 0, -0.88]
const DOWN: Vec3 = [0.66, 0.43, 0.14]

// What the scale's display (and the card) say at a moment: racing digits, then Pip's weight
export function scaleReading(ms: number): { text: string; settled: boolean } {
  // a new number every 60 ms, so the scale and the card show the same one
  const u = Math.floor((ms % SCALE_LOOP_MS) / 60) * 60
  if (u >= READ_FROM && u < SETTLED_FROM) {
    const whole = String(10 + Math.floor((u * 7.3) % 90)).padStart(2, '0')
    return { text: `${whole}.${Math.floor((u / 30) % 10)}`, settled: false }
  }
  if (u >= SETTLED_FROM) return { text: PIP_WEIGHT, settled: u < OFF_FROM }
  return { text: '00.0', settled: false }
}

export const scaleMove: PipMove = {
  still: '/images/pip/scale.webp',
  stillAt: 3200,
  pose: (ms) => {
    const u = ms % SCALE_LOOP_MS
    const reading = u >= READ_FROM && u < SETTLED_FROM
    const settled = u >= SETTLED_FROM && u < OFF_FROM
    // hop on, stay, hop off: 0 behind the scale, 1 on it
    const k = u < OFF_FROM ? ease((u - 500) / 600) : 1 - ease((u - OFF_FROM) / 600)
    const up = Math.sin(k * Math.PI)
    const place = mix3(BEHIND, ON, k)
    // a dip before the jump and another on landing
    const dip = (from: number, to: number) => (u > from && u < to ? Math.sin(((u - from) / (to - from)) * Math.PI) : 0)
    const flap = Math.sin(u / 70) * 0.06
    const cheer = settled ? Math.min(1, (u - SETTLED_FROM) / 150, (OFF_FROM - u) / 200) : 0
    const lift = Math.max(up, cheer)
    const leftHand = mix3(DOWN, [0.95, 1.05 + cheer * flap, 0.12], lift)
    const bounce = settled ? (u - SETTLED_FROM) / (OFF_FROM - SETTLED_FROM) : 1
    return {
      heading: HEADING,
      view: VIEW,
      at: [place[0], place[1] + up * 0.3, place[2]],
      bob: Math.abs(Math.sin(bounce * Math.PI * 3)) * 0.1 * (1 - bounce),
      squash: 1 + Math.sin(ms / 500) * 0.01 - 0.09 * (dip(250, 500) + dip(1100, 1300) + dip(4700, 4900)),
      nod: reading ? 0.24 + Math.sin(u / 160) * 0.03 : 0,
      look: reading ? [0, -0.035] : [0, 0],
      closed: !reading && blinking(u, 3700),
      happy: settled,
      blush: settled ? 0.95 : 0.6,
      leftHand,
      rightHand: mirror(leftHand),
      leftOut: [1, -lift, 0],
      rightOut: [-1, -lift, 0],
      leftFoot: [0, 0, up * 0.4],
      rightFoot: [0, 0, up * 0.4],
      prop: 'scale',
      lit: reading ? mix(0.45, 0.75, 0.5 + 0.5 * Math.sin(u / 40)) : settled ? 1 : 0,
      mat: 'tile',
    }
  },
  // the reading, written along the scale's slanted display
  extras: (page, ms, _dark, size) => {
    const u = ms % SCALE_LOOP_MS
    if (u < READ_FROM || u >= OFF_FROM) return
    const spot = (x: number, up: number) => toPicture(turned([x, 0.182 + up * 0.523, 0.772 - up * 0.853], HEADING), size, VIEW)
    const [x, y] = spot(0, 0)
    const [rx, ry] = spot(1, 0)
    const [ux, uy] = spot(0, 1)
    page.save()
    page.transform(rx - x, ry - y, x - ux, y - uy, x, y)
    page.font = '700 0.27px "Space Grotesk Variable", ui-sans-serif, sans-serif'
    page.textAlign = 'center'
    page.textBaseline = 'middle'
    page.fillStyle = '#0c2a1c'
    page.fillText(scaleReading(ms).text, 0, 0.012)
    page.restore()
  },
}
