// The posable Pip, for the loading screens (lib/pip/phone, scale and home). The same way of drawing as
// the squat in lib/penguinRig: every part is placed in 3D and seen from 45 degrees, round parts are
// ellipsoids drawn as SVG ellipses with their own shading, flat things are polygons and boxes, and
// everything is drawn far to near like a painter. Here Pip can stand anywhere, face any way and take a
// pose (arms, feet, eyes, head), so each screen only says what Pip is doing at a given moment.
// No package and no image files.
import type { SvgNode } from '../penguinRig'

export type Vec = { x: number; y: number; z: number }
export const V = (x: number, y: number, z: number): Vec => ({ x, y, z })
export const add = (...vs: Vec[]) => vs.reduce((a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z))
export const sub = (a: Vec, b: Vec) => V(a.x - b.x, a.y - b.y, a.z - b.z)
export const mul = (a: Vec, k: number) => V(a.x * k, a.y * k, a.z * k)
export const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z
export const cross = (a: Vec, b: Vec) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
export const len = (a: Vec) => Math.hypot(a.x, a.y, a.z)
export const norm = (a: Vec) => mul(a, 1 / len(a))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerpV = (a: Vec, b: Vec, t: number) => V(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t))
export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x))
export const ease = (t: number) => {
  const u = clamp(t)
  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2
}
export const fmt = (n: number) => n.toFixed(2)

// The camera: up is +y; we look from the front-right (+x, +z), a little above
const F = mul(norm(V(1, 0.45, 1)), -1)
const R = norm(cross(F, V(0, 1, 0)))
const U = cross(R, F)
const LIGHT = norm(V(0.35, 1, 0.75))
export const X = V(1, 0, 0)
export const Y = V(0, 1, 0)
export const Z = V(0, 0, 1)
// Where a 3D point lands on screen, and how far away it is (bigger is further)
export const project = (p: Vec): [number, number] => [dot(p, R), -dot(p, U)]
export const depth = (p: Vec) => dot(p, F)
export const pointsOf = (ps: Vec[]) => ps.map((p) => project(p).map(fmt).join(',')).join(' ')
const LS = (() => {
  const x = dot(LIGHT, R)
  const y = -dot(LIGHT, U)
  const n = Math.hypot(x, y)
  return [x / n, y / n]
})()

// Light, middle and shadow shade of each colour
const COLOURS = {
  navy: ['#5b72a0', '#26365a', '#0c1426'],
  white: ['#ffffff', '#f1f5f9', '#b8c4d4'],
  orange: ['#fed7aa', '#f97316', '#9a3412'],
  leaf: ['#bbf7d0', '#16a34a', '#14532d'],
  cup: ['#a7f3d0', '#10b981', '#065f46'],
  can: ['#bae6fd', '#0ea5e9', '#075985'],
  // Pip's backpack on the public pages (lib/pip/guide)
  pack: ['#f3e3c3', '#c49a64', '#6e4c2a'],
  pocket: ['#fbefd8', '#d8b37e', '#8a6438'],
} as const
export type Colour = keyof typeof COLOURS

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}

// One picture being put together: shapes go in with how far away they are, and nodes() hands them
// back far to near
export class PipScene {
  private items: { d: number; node: SvgNode }[] = []
  private ids = 0
  readonly dark: boolean
  constructor(dark: boolean) {
    this.dark = dark
  }
  get size() {
    return this.items.length
  }
  push(d: number, node: SvgNode) {
    this.items.push({ d, node })
  }
  // Wraps everything pushed since `from` in a transform, with its distance squeezed by `squeeze`
  // around `pivot` (to draw Pip smaller in a room)
  wrap(from: number, transform: string, pivot: number, squeeze: number) {
    for (const item of this.items.slice(from)) {
      item.d = pivot + (item.d - pivot) * squeeze
      item.node = ['g', { transform }, [item.node]]
    }
  }
  nodes(): SvgNode[] {
    return [...this.items].sort((a, b) => b.d - a.d).map((item) => item.node)
  }

  // The outline of an ellipsoid seen from far away is an ellipse: add up the screen shadow of each axis
  ellipsoid(c: Vec, axes: Vec[], radii: number[], colour: Colour, { bias = 0, rim = false } = {}) {
    let a = 0
    let b = 0
    let cc = 0
    axes.forEach((axis, i) => {
      const x = dot(axis, R) * radii[i]
      const y = -dot(axis, U) * radii[i]
      a += x * x
      b += x * y
      cc += y * y
    })
    const mid = (a + cc) / 2
    const spread = Math.sqrt(((a - cc) / 2) ** 2 + b * b)
    const r1 = Math.sqrt(mid + spread)
    const r2 = Math.sqrt(Math.max(mid - spread, 1e-6))
    const angle = ((Math.atan2(2 * b, a - cc) / 2) * 180) / Math.PI
    const [x, y] = project(c)
    const k = Math.min(r1, r2)
    const [light, base, dark] = COLOURS[colour]
    const id = `pip${this.ids++}`
    this.push(depth(c) + bias, ['g', {}, [
      ['radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: fmt(x - LS[0] * k * 0.1), cy: fmt(y - LS[1] * k * 0.1), fx: fmt(x + LS[0] * k * 0.5), fy: fmt(y + LS[1] * k * 0.5), r: fmt(Math.max(r1, r2) * 1.12) }, [
        ['stop', { offset: 0, 'stop-color': light }],
        ['stop', { offset: 0.5, 'stop-color': base }],
        ['stop', { offset: 1, 'stop-color': dark }],
      ]],
      ['ellipse', {
        cx: fmt(x), cy: fmt(y), rx: fmt(r1), ry: fmt(r2), transform: `rotate(${fmt(angle)} ${fmt(x)} ${fmt(y)})`, fill: `url(#${id})`,
        stroke: rim && this.dark ? 'rgba(148,163,184,.35)' : 'rgba(15,23,42,.12)', 'stroke-width': rim && this.dark ? 0.6 : 0.3,
      }],
    ]])
  }

  // A box along any three axes (half sizes in h); only the faces turned to the camera are drawn, each
  // lit by how much it faces the light
  box(c: Vec, ax: Vec, ay: Vec, az: Vec, h: [number, number, number], colour: string, bias = 0, stroke = 'rgba(0,0,0,.12)') {
    const corner = (i: number, j: number, k: number) => add(c, mul(ax, i * h[0]), mul(ay, j * h[1]), mul(az, k * h[2]))
    const faces: [Vec, [number, number, number][]][] = [
      [ax, [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]],
      [mul(ax, -1), [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
      [ay, [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
      [mul(ay, -1), [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
      [az, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
      [mul(az, -1), [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]]],
    ]
    const kids: SvgNode[] = []
    for (const [normal, corners] of faces) {
      if (dot(normal, F) >= 0) continue
      kids.push(['polygon', {
        points: pointsOf(corners.map((q) => corner(...q))),
        fill: shade(colour, 0.62 + 0.45 * Math.max(0, dot(normal, LIGHT))),
        stroke, 'stroke-width': 0.3, 'stroke-linejoin': 'round',
      }])
    }
    this.push(depth(c) + bias, ['g', {}, kids])
  }

  poly(ps: Vec[], attrs: Record<string, string | number>, d: number) {
    this.push(d, ['polygon', { points: pointsOf(ps), ...attrs }])
  }

  line(ps: Vec[], attrs: Record<string, string | number>, d: number) {
    this.push(d, ['polyline', { points: pointsOf(ps), fill: 'none', ...attrs }])
  }

  // A flat round mat on the floor
  disc(c: Vec, r: number, fill: string, d: number, extra: Record<string, string | number> = {}) {
    const ps = Array.from({ length: 36 }, (_, i) => {
      const a = (i / 36) * 2 * Math.PI
      return V(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r * 0.9)
    })
    this.poly(ps, { fill, ...extra }, d)
  }
}

// One flipper's direction in Pip's own frame: x forward, y up, z out to that side
type Arms = Partial<Record<1 | -1, Vec>>

export type PipPose = {
  pos: Vec // where Pip stands (feet on the floor)
  h: number // which way Pip faces, in radians (0 is +x)
  t?: number // the clock, for the head feathers' sway
  bob?: number // up off the floor
  roll?: number // waddle from side to side
  lean?: number // lean forward
  nod?: number // head down (or up, below 0)
  squash?: number // 1 is normal; less is squashed down
  feet?: [leftLift: number, rightLift: number, leftForward: number, rightForward: number]
  arms?: Arms // 1 is Pip's right flipper, -1 the left
  eyes?: 'open' | 'closed' | 'happy'
  look?: [number, number] // eyes moved on screen
  beak?: number // beak open a little
  blush?: number // how pink the cheeks are
  feather?: number // how much the head feathers sway
  floorY?: number // the height of what Pip stands on, for the shadow
}

export type Hand = { p: Vec; near: boolean }
export type PipRig = { hands: Record<1 | -1, Hand>; headC: Vec; hf: Vec; hup: Vec; side: Vec; fwd: Vec; up: Vec }

// Draws Pip in a pose and says where the flippers and head ended up, so a screen can put things in
// Pip's flippers (a phone, a cup) or near the beak
export function drawPip(scene: PipScene, o: PipPose): PipRig {
  const { pos, h } = o
  const f0 = V(Math.cos(h), 0, Math.sin(h))
  const s0 = V(-Math.sin(h), 0, Math.cos(h))
  const at = (x: number, y: number, z: number) => add(pos, mul(f0, x), V(0, y, 0), mul(s0, z))
  const up = norm(add(Y, mul(s0, Math.sin(o.roll ?? 0)), mul(f0, Math.sin(o.lean ?? 0))))
  const fwd = norm(sub(f0, mul(up, dot(f0, up))))
  const side = cross(fwd, up)
  const back = mul(fwd, -1)
  const sq = o.squash ?? 1
  const bob = o.bob ?? 0
  const body = at(0, 16.5 * sq + 0.9 + bob, 0)
  const dark = scene.dark

  // a soft shadow on whatever Pip stands on; it fades as Pip jumps
  const shadow = Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * 2 * Math.PI
    return V(pos.x + Math.cos(t) * 11, (o.floorY ?? pos.y) + 0.9, pos.z + Math.sin(t) * 10)
  })
  scene.push(900 + depth(pos) * 0.001, ['polygon', { points: pointsOf(shadow), fill: dark ? 'rgba(0,0,0,.55)' : 'rgba(15,23,42,.28)', filter: 'url(#pip-blur)', opacity: fmt(clamp(1 - bob / 8)) }])

  // flat orange paddle feet, toes turned out a little
  const feet = o.feet ?? [0, 0, 0, 0]
  for (const sd of [1, -1] as const) {
    const k = sd > 0 ? 0 : 1
    const turn = (20 * sd * Math.PI) / 180
    const fx = add(mul(f0, Math.cos(turn)), mul(s0, Math.sin(turn)))
    const fz = add(mul(f0, -Math.sin(turn)), mul(s0, Math.cos(turn)))
    const heel = at(6 + feet[k + 2], feet[k], 5.4 * sd)
    const on = (x: number, z: number) => add(heel, mul(fx, x), mul(fz, z), V(0, 0.7, 0))
    const outline = [on(-1.5, -1.6), on(3, -3.2), on(7.6, -4.6), on(9.2, -3.9), on(8, -2.2), on(9.6, -1), on(10, 0), on(9.6, 1), on(8, 2.2), on(9.2, 3.9), on(7.6, 4.6), on(3, 3.2), on(-1.5, 1.6), on(-2.4, 0)]
    scene.push(depth(heel) - 40, ['g', {}, [
      ['polygon', { points: pointsOf(outline.map((p) => add(p, V(0, -1.1, 0)))), fill: '#9a3412' }],
      ['polygon', { points: pointsOf(outline), fill: '#f97316', stroke: '#c2410c', 'stroke-width': 0.35, 'stroke-linejoin': 'round' }],
      ...([[-0.8, 7.4, -2.6], [0, 8.4, 0], [0.8, 7.4, 2.6]] as const).map(([z1, x2, z2]): SvgNode => ['polyline', { points: pointsOf([on(1.5, z1), on(x2, z2)]), stroke: '#ea580c', 'stroke-width': 0.5, 'stroke-linecap': 'round', fill: 'none' }]),
    ]])
  }

  // tail, body and white tummy
  scene.ellipsoid(add(body, mul(back, 11), mul(up, -12)), [fwd, up, side], [4.5, 2.2, 3.4], 'navy', { bias: 1 })
  scene.ellipsoid(body, [fwd, up, side], [13.5, 16.5 * sq, 14], 'navy', { rim: true })
  scene.ellipsoid(add(body, mul(fwd, 5.5), mul(up, -2)), [fwd, up, side], [9.5, 13.5 * sq, 11], 'white', { bias: -9 })

  // head, tipped forward by the nod
  const nod = o.nod ?? 0
  const hup = norm(add(mul(up, Math.cos(nod)), mul(fwd, Math.sin(nod))))
  const hfw = norm(cross(up, side))
  const hf = norm(sub(hfw, mul(hup, dot(hfw, hup))))
  const headC = add(body, mul(up, 16.5 * sq), mul(fwd, 1.5))
  const hd = depth(headC)
  scene.ellipsoid(headC, [hf, hup, side], [11.5, 11, 11.5], 'navy', { rim: true, bias: -1 })
  scene.ellipsoid(add(headC, mul(hf, 5.2), mul(hup, -1.2)), [hf, hup, side], [7, 8, 9], 'white', { bias: -7 })
  const look = o.look ?? [0, 0]
  for (const sd of [1, -1]) {
    const eye = add(headC, mul(hf, 10.6), mul(hup, 1.6), mul(side, 4.3 * sd))
    if (depth(eye) > hd) continue // the far eye is behind the head
    const [x0, y0] = project(eye)
    const x = x0 + look[0]
    const y = y0 + look[1]
    const ink = { fill: 'none', stroke: '#0f172a', 'stroke-width': 0.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }
    let eyeNode: SvgNode
    if (o.eyes === 'closed') eyeNode = ['path', { d: `M${fmt(x - 1.6)} ${fmt(y)} Q${fmt(x)} ${fmt(y + 1.1)} ${fmt(x + 1.6)} ${fmt(y)}`, ...ink }]
    else if (o.eyes === 'happy') eyeNode = ['path', { d: `M${fmt(x - 1.6)} ${fmt(y + 0.5)} Q${fmt(x)} ${fmt(y - 1.4)} ${fmt(x + 1.6)} ${fmt(y + 0.5)}`, ...ink }]
    else eyeNode = ['g', {}, [
      ['ellipse', { cx: fmt(x), cy: fmt(y), rx: 1.55, ry: 1.9, fill: '#0f172a' }],
      ['circle', { cx: fmt(x + 0.55), cy: fmt(y - 0.7), r: 0.6, fill: '#fff' }],
      ['circle', { cx: fmt(x - 0.5), cy: fmt(y + 0.6), r: 0.28, fill: '#fff' }],
    ]]
    scene.push(hd - 30, eyeNode)
    const cheek = add(headC, mul(hf, 9.2), mul(hup, -2.6), mul(side, 7.3 * sd))
    if (depth(cheek) < hd) {
      const [cx, cy] = project(cheek)
      scene.push(hd - 29, ['ellipse', { cx: fmt(cx), cy: fmt(cy), rx: 2.3, ry: 1.3, fill: '#fb7185', opacity: o.blush ?? 0.5 }])
    }
  }
  scene.ellipsoid(add(headC, mul(hf, 11.6), mul(hup, -1.2)), [hf, hup, side], [3.2, 1.5 + (o.beak ?? 0) * 0.6, 2.3], 'orange', { bias: -30 })

  // the green headband: only the part on our side, split where it wraps round the back
  const band: Vec[] = []
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * 2 * Math.PI
    const p = add(headC, mul(hup, 4.6), mul(hf, Math.cos(t) * 10.9), mul(side, Math.sin(t) * 10.9))
    if (depth(p) < hd + 1.5) band.push(p)
  }
  const angleOf = (p: Vec) => Math.atan2(dot(sub(p, headC), side), dot(sub(p, headC), hf))
  band.sort((p, q) => angleOf(p) - angleOf(q))
  const runs: Vec[][] = [[]]
  band.forEach((p, i) => {
    if (i && len(sub(p, band[i - 1])) > 6) runs.push([])
    runs[runs.length - 1].push(p)
  })
  for (const run of runs) {
    scene.line(run, { stroke: '#10b981', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, hd - 14)
    scene.push(hd - 14.1, ['polyline', { points: run.map((p) => { const q = project(p); return [q[0], q[1] - 0.7].map(fmt).join(',') }).join(' '), fill: 'none', stroke: '#6ee7b7', 'stroke-width': 0.7, 'stroke-linecap': 'round', opacity: 0.8 }])
  }
  // three little head feathers
  const top = add(headC, mul(hup, 10.5))
  const sway = Math.sin((o.t ?? 0) / 250) * (o.feather ?? 0.8)
  for (const [dz, hh, l2] of [[-1.6, 3.5, -2], [0, 4.8, -0.5], [1.6, 3.4, 1]]) {
    const a = add(top, mul(side, dz))
    const b = add(a, mul(hup, hh), mul(hf, l2 + sway * 0.4))
    const A = project(a)
    const B = project(b)
    scene.push(hd + 2, ['path', { d: `M${fmt(A[0])} ${fmt(A[1])} Q${fmt((A[0] + B[0]) / 2 + 1)} ${fmt((A[1] + B[1]) / 2)} ${fmt(B[0])} ${fmt(B[1])}`, fill: 'none', stroke: '#26365a', 'stroke-width': 1.5, 'stroke-linecap': 'round' }])
  }

  // flippers, pointing where the pose says
  const hands = {} as Record<1 | -1, Hand>
  for (const sd of [1, -1] as const) {
    const a = o.arms?.[sd] ?? V(0.1, -1, 0.45)
    const dir = norm(add(mul(fwd, a.x), mul(up, a.y), mul(side, a.z * sd)))
    const shoulder = add(body, mul(up, 6 * sq), mul(side, 12 * sd))
    const length = 13
    const c = cross(dir, fwd)
    const flat = norm(len(c) > 1e-6 ? c : side)
    const near = dot(mul(side, sd), F) < 0
    scene.ellipsoid(add(shoulder, mul(dir, length / 2)), [dir, flat, norm(cross(dir, flat))], [length / 2 + 2, 4, 1.8], 'navy', { rim: true, bias: near ? -12 : 4 })
    hands[sd] = { p: add(shoulder, mul(dir, length)), near }
  }
  return { hands, headC, hf, hup, side, fwd, up }
}

// Blinks for a moment every few seconds
export const blinking = (ms: number, every = 3800) => ms % every < 130
