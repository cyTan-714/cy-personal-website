// Weight's loading screen: Pip hops onto a bathroom scale, the reading races while it weighs, then
// settles on 23.4 kg and Pip does a happy little bounce before hopping off again.
import type { SvgNode } from '../penguinRig'
import { blinking, depth, drawPip, ease, lerp, PipScene, V, X, Y, Z, type PipPose, type Vec } from './rig'

// One hop on and off takes this long
export const SCALE_LOOP_MS = 5200
const BESIDE = V(-11, 0, 11)
const TOP = 2.2
const ON = V(0, TOP, 0)
// While the scale reads, and once it has settled (in ms into the loop)
const READ_FROM = 1300
const SETTLED_FROM = 2900
const OFF_FROM = 4100
// Pip's weight. A penguin chick, so not a real member's number.
export const PIP_WEIGHT = '23.4'

// What the scale's display (and the card) say at a moment: racing digits, then Pip's weight
export function scaleReading(ms: number): { text: string; settled: boolean } {
  const u = ms % SCALE_LOOP_MS
  if (u >= READ_FROM && u < SETTLED_FROM) {
    const whole = String(10 + Math.floor((u * 7.3) % 90)).padStart(2, '0')
    return { text: `${whole}.${Math.floor((u / 30) % 10)}`, settled: false }
  }
  if (u >= SETTLED_FROM) return { text: PIP_WEIGHT, settled: u < OFF_FROM }
  return { text: '00.0', settled: false }
}

const hop = (k: number, a: Vec, b: Vec) => {
  const e = ease(k)
  return V(lerp(a.x, b.x, e), lerp(a.y, b.y, e) + Math.sin(k * Math.PI) * 7, lerp(a.z, b.z, e))
}

export function scaleScene(ms: number, dark: boolean): SvgNode[] {
  const scene = new PipScene(dark)
  const u = ms % SCALE_LOOP_MS
  scene.disc(V(0, 0, 0), 24, dark ? '#1e293b' : '#e2e8f0', 3000, { stroke: dark ? '#334155' : '#cbd5e1', 'stroke-width': 1.2 })
  // the scale, with its little display lighting up while it reads
  scene.box(V(0, 1.1, 0), X, Y, Z, [10, 1.1, 9], dark ? '#cbd5e1' : '#f8fafc', 10, 'rgba(15,23,42,.25)')
  const reading = u >= READ_FROM && u < SETTLED_FROM
  const settled = u >= SETTLED_FROM && u < OFF_FROM
  const display = [V(6.5, 2.25, -3.4), V(6.5, 2.25, 3.4), V(9, 2.25, 3.4), V(9, 2.25, -3.4)]
  const dd = depth(V(7.8, 2.2, 0))
  scene.poly(display, { fill: reading || settled ? '#064e3b' : '#334155', stroke: '#0f172a', 'stroke-width': 0.3 }, dd - 15)
  if (reading || settled) {
    scene.poly(display.map((p) => V(lerp(7.75, p.x, 0.7), p.y + 0.02, p.z * 0.7)), { fill: settled ? '#34d399' : '#10b981', opacity: reading ? (0.5 + 0.5 * Math.sin(u / 40)).toFixed(2) : 1 }, dd - 16)
  }

  // beside the scale, hop on, look down at the reading, a happy bounce, hop off
  const pose: PipPose = { pos: BESIDE, h: Math.PI / 4 - 0.15, t: ms, eyes: blinking(u, 3700) ? 'closed' : 'open', blush: 0.5 }
  const flap = { 1: V(0.2, 0.4, 1), [-1]: V(0.2, 0.4, 1) }
  if (u < 500) pose.squash = 1 - 0.08 * Math.sin((u / 500) * Math.PI)
  else if (u < 1100) {
    pose.pos = hop((u - 500) / 600, BESIDE, ON)
    pose.arms = flap
  } else if (u < READ_FROM) {
    pose.pos = ON
    pose.squash = 1 - 0.1 * Math.sin(((u - 1100) / 200) * Math.PI)
  } else if (u < OFF_FROM) {
    pose.pos = ON
    pose.nod = 0.35
    pose.look = [0.5, 1.2]
    if (reading) {
      pose.eyes = 'open'
      pose.nod = 0.35 + Math.sin(u / 160) * 0.04
    }
    if (settled) {
      const k = (u - SETTLED_FROM) / (OFF_FROM - SETTLED_FROM)
      pose.eyes = 'happy'
      pose.blush = 0.9
      pose.nod = 0.1
      pose.look = [0, 0]
      pose.bob = Math.abs(Math.sin(k * Math.PI * 3)) * 1.6 * (1 - k)
      pose.arms = { 1: V(0.3, 1, 0.7 + Math.sin(u / 70) * 0.2), [-1]: V(0.3, 1, 0.7 - Math.sin(u / 70) * 0.2) }
    }
  } else if (u < 4700) {
    pose.pos = hop((u - OFF_FROM) / 600, ON, BESIDE)
    pose.arms = flap
  }
  pose.floorY = Math.abs(pose.pos.x) < 9 && pose.pos.y >= TOP - 0.01 ? TOP : 0
  drawPip(scene, pose)
  return scene.nodes()
}
