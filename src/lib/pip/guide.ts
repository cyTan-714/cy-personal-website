import type { SvgNode } from '../penguinRig'
import { add, blinking, clamp, depth, drawPip, lerp, mul, norm, pointsOf, project, V, type PipPose, type PipRig, type PipScene, type Vec } from './rig'

// Pip as the guide in CY's World (Home, Part 112): its pose at each moment, the backpack it wears on
// the public pages and the tiny CV it holds up at Resume. Pip is drawn standing at (0, 0, 0); the room
// moves the drawing to the right place.

// The places Pip can stand: by the window (home) or beside one of the room's pins
export type Spot = 'home' | 'projects' | 'tracker' | 'about' | 'resume'

export type GuideMoment = {
  now: number // the clock, in milliseconds
  h: number // which way Pip faces
  walking: boolean
  spot: Spot // where Pip is (or is going)
  greetAt: number // when Pip first waved hello; at home it waves again every 7 seconds
  hopAt: number // when someone tapped Pip (0 for never), for a happy little hop
  idle: boolean // nothing has happened for a while, so Pip looks around
}

// The way Pip faces to walk a step across the screen (dx, dy): try each heading and keep the one
// whose drawing points the same way. Only 0 to 135 degrees, so Pip always shows its front: the rig
// can't draw its back.
export function headingFor(dx: number, dy: number) {
  let best = 0
  let bestDot = -9
  for (let i = 0; i <= 27; i++) {
    const h = (i / 72) * Math.PI * 2
    const [x, y] = project(V(Math.cos(h), 0, Math.sin(h)))
    const d = (x * dx + y * dy) / (Math.hypot(x, y) * Math.hypot(dx, dy) || 1)
    if (d > bestDot) {
      bestDot = d
      best = h
    }
  }
  return best
}

export function drawGuide(scene: PipScene, m: GuideMoment) {
  const { now } = m
  let arms: Partial<Record<1 | -1, Vec>> = {}
  const o: PipPose = { pos: V(0, 0, 0), h: m.h, t: now, eyes: blinking(now, 3700) ? 'closed' : 'open', blush: 0.5 }

  if (m.walking) {
    // a waddle: rock from side to side, lift each foot in turn and swing the flippers
    const ph = (now / 1000) * Math.PI * 3.2
    o.roll = Math.sin(ph) * 0.14
    o.bob = Math.abs(Math.sin(ph)) * 1.2
    o.feet = [Math.max(0, Math.sin(ph)) * 2.2, Math.max(0, -Math.sin(ph)) * 2.2, Math.sin(ph) * 2.5, -Math.sin(ph) * 2.5]
    arms = { 1: V(0.1, -1, 0.9 + Math.sin(ph) * 0.25), [-1]: V(0.1, -1, 0.9 - Math.sin(ph) * 0.25) }
    o.feather = 2
  } else {
    o.bob = Math.sin(now / 500) * 0.25
    if (m.spot !== 'home') {
      // point at the pin: higher for the monitors and the rack
      arms = { 1: norm(V(1, m.spot === 'tracker' || m.spot === 'projects' ? 0.6 : 0.3, 0.15)) }
      if (m.spot === 'resume') arms[-1] = norm(V(0.9, 0.1, -0.2)) // holds the CV up
      if (o.eyes !== 'closed') o.eyes = 'happy'
    } else {
      const w = (now - m.greetAt) % 7000
      if (w >= 0 && w < 1800) {
        const up = Math.sin((w / 1800) * Math.PI)
        arms = { [-1]: norm(V(0.3, lerp(-1, 1.1, up), lerp(0.45, 0.9, up) + Math.sin(w / 90) * 0.35 * up)) }
        if (up > 0.3) o.eyes = 'happy'
      }
      if (m.idle) o.look = [Math.sin(now / 900) * 1.4, 0]
    }
  }

  if (m.hopAt) {
    const u = clamp((now - m.hopAt) / 700)
    if (u < 1) {
      o.bob = Math.sin(u * Math.PI) * 8
      o.eyes = 'happy'
      o.blush = 0.9
      arms = { 1: V(0.2, 0.4, 1), [-1]: V(0.2, 0.4, 1) }
    }
  }

  o.arms = arms
  const rig = drawPip(scene, o)
  drawBackpack(scene, rig)
  if (m.spot === 'resume' && !m.walking) drawCv(scene, rig)
}

// A soft tan backpack with a flap and a front pocket, and two straps that come over the shoulders and
// run down the edge of the chest to under the flippers. The straps are drawn in short pieces, and only
// the pieces on the side of the body that faces us, so the body hides the rest.
function drawBackpack(scene: PipScene, rig: PipRig) {
  const { fwd, up, side } = rig
  const body = add(rig.headC, mul(up, -16.5), mul(fwd, -1.5))
  const at = (f: number, u: number, s: number) => add(body, mul(fwd, f), mul(up, u), mul(side, s))
  scene.ellipsoid(at(-12.6, 1.5, 0), [fwd, up, side], [4.2, 9.5, 8.6], 'pack')
  scene.ellipsoid(at(-13.2, 8.2, 0), [fwd, up, side], [3.4, 2.6, 7.4], 'pack')
  scene.ellipsoid(at(-16.2, -2.4, 0), [fwd, up, side], [1.9, 4, 5.4], 'pocket')

  for (const sd of [1, -1]) {
    const pts: Vec[] = []
    for (let i = 0; i <= 24; i++) {
      const t = ((150 - (i / 24) * 165) * Math.PI) / 180
      const sx = (8.2 + 2.6 * Math.max(0, -Math.sin(t) + 0.3)) * sd
      const r = Math.sqrt(Math.max(0.05, 1 - (sx / 14) ** 2)) * 1.04
      pts.push(at(Math.cos(t) * 13.5 * r, Math.sin(t) * 16.5 * r * 0.72 - 0.8, sx))
    }
    for (let i = 0; i < pts.length - 1; i++) {
      if (i > 3 && i < 9) continue // under the head
      const mid = mul(add(pts[i], pts[i + 1]), 0.5)
      // the side of the body this piece is on: skip it when that side faces away from us
      if (depth(mid) - depth(body) > 2) continue
      const points = pointsOf([pts[i], pts[i + 1]])
      scene.push(depth(mid) - 12, ['polyline', { points, stroke: '#7a5432', 'stroke-width': 2.1, 'stroke-linecap': 'round', fill: 'none' }])
      scene.push(depth(mid) - 12.1, ['polyline', { points, stroke: '#c99b62', 'stroke-width': 0.8, 'stroke-linecap': 'round', fill: 'none' }])
    }
    // a little buckle where the strap ends on the chest
    const end = pts[pts.length - 1]
    const [x, y] = project(end)
    scene.push(depth(end) - 12.2, ['circle', { cx: x.toFixed(2), cy: y.toFixed(2), r: 0.9, fill: '#e8c27a', stroke: '#7a5432', 'stroke-width': 0.4 }])
  }
}

// A tiny CV in Pip's other flipper: a white page with three orange lines
function drawCv(scene: PipScene, rig: PipRig) {
  const p = rig.hands[-1].p
  const corner = (s: number, y: number) => add(p, mul(rig.side, s), V(0, y, 0))
  const page = [corner(0, 0), corner(-7, 0), corner(-7, 9), corner(0, 9)]
  const lines: SvgNode[] = [2.5, 4.5, 6.5].map((y) => [
    'polyline',
    { points: pointsOf([corner(-1.4, y), corner(-5.6, y)]), stroke: '#ff7a3d', 'stroke-width': 0.7 },
  ])
  scene.push(depth(p) - 30, ['g', {}, [['polygon', { points: pointsOf(page), fill: '#fff', stroke: '#c9b39a', 'stroke-width': 0.5 }], ...lines]])
}
