// Pip, the penguin on the wake-up screen, squatting a little barbell (WakeScreen). Our own drawing,
// done in code: every part is placed in 3D for each moment of a rep and seen from 45 degrees, half
// way between the front and the side. Round parts are ellipsoids, drawn as SVG ellipses with their
// own highlight and shadow; the platform is boxes; the plates are short cylinders. Everything is then
// drawn far to near, like a painter. No package and no image files.
//
// penguinScene gives plain [tag, attributes, children] lists, so this file has no DOM in it;
// toSvgNode turns one into a real SVG element.

export type SvgNode = [tag: string, attrs: Record<string, string | number>, kids?: SvgNode[]]

type Vec = { x: number; y: number; z: number }
const V = (x: number, y: number, z: number): Vec => ({ x, y, z })
const add = (...vs: Vec[]) => vs.reduce((a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z))
const sub = (a: Vec, b: Vec) => V(a.x - b.x, a.y - b.y, a.z - b.z)
const mul = (a: Vec, k: number) => V(a.x * k, a.y * k, a.z * k)
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z
const cross = (a: Vec, b: Vec) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
const norm = (a: Vec) => mul(a, 1 / Math.hypot(a.x, a.y, a.z))
const rad = (degrees: number) => (degrees * Math.PI) / 180
const fmt = (n: number) => n.toFixed(2)

// The camera: Pip faces +x, up is +y. We look from the front-right, a little above.
const F = mul(norm(V(1, 0.45, 1)), -1) // the way the camera looks
const R = norm(cross(F, V(0, 1, 0))) // screen right
const U = cross(R, F) // screen up
const LIGHT = norm(V(0.35, 1, 0.75))
const X = V(1, 0, 0)
const Y = V(0, 1, 0)
const Z = V(0, 0, 1)
const project = (p: Vec): [number, number] => [dot(p, R), -dot(p, U)]
const depth = (p: Vec) => dot(p, F) // bigger is further away
const pointsOf = (ps: Vec[]) => ps.map((p) => project(p).map(fmt).join(',')).join(' ')
// Where the light comes from, on screen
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
  steel: ['#f8fafc', '#cbd5e1', '#64748b'],
  plate: ['#64748b', '#334155', '#0f172a'],
  plate2: ['#94a3b8', '#475569', '#1e293b'],
} as const
type Colour = keyof typeof COLOURS

// One rep takes this long: a slow way down, a little bounce, a quick push up, a breath at the top
export const REP_MS = 2800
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
// The rep is counted when Pip is back up: this far into it
export const REP_DONE_AT = 0.8

type Item = { d: number; node: SvgNode }

class Scene {
  items: Item[] = []
  ids = 0
  dark: boolean
  constructor(dark: boolean) {
    this.dark = dark
  }
  push(d: number, node: SvgNode) {
    this.items.push({ d, node })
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
    const [light, base, shadow] = COLOURS[colour]
    const id = `pip${this.ids++}`
    this.push(depth(c) + bias, ['g', {}, [
      ['radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: fmt(x - LS[0] * k * 0.1), cy: fmt(y - LS[1] * k * 0.1), fx: fmt(x + LS[0] * k * 0.5), fy: fmt(y + LS[1] * k * 0.5), r: fmt(Math.max(r1, r2) * 1.12) }, [
        ['stop', { offset: 0, 'stop-color': light }],
        ['stop', { offset: 0.5, 'stop-color': base }],
        ['stop', { offset: 1, 'stop-color': shadow }],
      ]],
      ['ellipse', {
        cx: fmt(x), cy: fmt(y), rx: fmt(r1), ry: fmt(r2), transform: `rotate(${fmt(angle)} ${fmt(x)} ${fmt(y)})`, fill: `url(#${id})`,
        // in dark mode a faint rim light keeps the navy from melting into the background
        stroke: rim && this.dark ? 'rgba(148,163,184,.35)' : 'rgba(15,23,42,.12)', 'stroke-width': rim && this.dark ? 0.6 : 0.3,
      }],
    ]])
  }

  box(c: Vec, half: [number, number, number], colour: string) {
    const corner = (i: number, j: number, k: number) => add(c, V(i * half[0], j * half[1], k * half[2]))
    const faces: [Vec, number[][]][] = [
      [X, [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]],
      [mul(X, -1), [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
      [Y, [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
      [Z, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
      [mul(Z, -1), [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]]],
    ]
    for (const [normal, corners] of faces) {
      if (dot(normal, F) >= 0) continue // facing away
      const lit = 0.62 + 0.45 * Math.max(0, dot(normal, LIGHT))
      this.push(depth(c) + 3, ['polygon', { points: pointsOf(corners.map(([i, j, k]) => corner(i, j, k))), fill: tint(colour, lit), stroke: 'rgba(0,0,0,.12)', 'stroke-width': 0.3 }])
    }
  }

  tube(a: Vec, b: Vec, r: number, colour: Colour) {
    const [ax, ay] = project(a)
    const [bx, by] = project(b)
    const [light, base, shadow] = COLOURS[colour]
    const line = (lift: number, stroke: string, width: number): SvgNode => [
      'line', { x1: fmt(ax), y1: fmt(ay - lift), x2: fmt(bx), y2: fmt(by - lift), stroke, 'stroke-width': fmt(width), 'stroke-linecap': 'round' },
    ]
    this.push((depth(a) + depth(b)) / 2, ['g', {}, [line(0, shadow, 2 * r), line(r * 0.3, base, 1.3 * r), line(r * 0.55, light, 0.5 * r)]])
  }

  // A plate on the bar: a short cylinder along z, its edge found as the outline around both faces
  plate(c: Vec, r: number, thick: number, colour: Colour) {
    const ring = (centre: Vec, radius: number, n = 32) =>
      Array.from({ length: n }, (_, i) => add(centre, V(Math.cos((i / n) * 2 * Math.PI) * radius, Math.sin((i / n) * 2 * Math.PI) * radius, 0)))
    const front = dot(Z, F) < 0 ? Z : mul(Z, -1)
    const fc = add(c, mul(front, thick / 2))
    const bc = add(c, mul(front, -thick / 2))
    const [light, base, shadow] = COLOURS[colour]
    const [cx, cy] = project(fc)
    const id = `pip${this.ids++}`
    this.push(depth(c), ['g', {}, [
      ['polygon', { points: hull(ring(bc, r).concat(ring(fc, r)).map(project)).map((p) => p.map(fmt).join(',')).join(' '), fill: shadow }],
      ['radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: fmt(cx), cy: fmt(cy), fx: fmt(cx + LS[0] * r * 0.4), fy: fmt(cy + LS[1] * r * 0.4), r: fmt(r * 1.3) }, [
        ['stop', { offset: 0, 'stop-color': light }],
        ['stop', { offset: 0.55, 'stop-color': base }],
        ['stop', { offset: 1, 'stop-color': shadow }],
      ]],
      ['polygon', { points: pointsOf(ring(fc, r)), fill: `url(#${id})`, stroke: 'rgba(0,0,0,.25)', 'stroke-width': 0.3 }],
      ['polygon', { points: pointsOf(ring(fc, r * 0.7)), fill: 'none', stroke: 'rgba(255,255,255,.16)', 'stroke-width': 0.6 }],
      ['polygon', { points: pointsOf(ring(add(fc, mul(front, 0.05)), r * 0.22, 16)), fill: '#cbd5e1', stroke: '#475569', 'stroke-width': 0.4 }],
    ]])
  }

  // Far to near, so nearer shapes cover further ones
  sorted() {
    return this.items.sort((a, b) => b.d - a.d).map((item) => item.node)
  }
}

function tint(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}

// The smallest convex outline around a set of screen points
function hull(points: [number, number][]) {
  const ps = points.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1])
  const turn = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: [number, number][] = []
  const upper: [number, number][] = []
  for (const p of ps) {
    while (lower.length > 1 && turn(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop()
    lower.push(p)
  }
  for (const p of ps.reverse()) {
    while (upper.length > 1 && turn(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop()
    upper.push(p)
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1))
}

// Everything to draw at this moment (ms since Pip started), in the site's light or dark theme
export function penguinScene(ms: number, dark: boolean): SvgNode[] {
  const u = (ms % REP_MS) / REP_MS
  const s = squatAt(u)
  const pushing = u > 0.47 && u < 0.79
  const blink = u > 0.9 && u < 0.94
  const breath = u > REP_DONE_AT ? Math.sin(((u - REP_DONE_AT) / (1 - REP_DONE_AT)) * Math.PI) : 0
  const scene = new Scene(dark)

  // The platform, rubber either side of a wooden middle, and a soft shadow that spreads as Pip sits
  scene.box(V(1, -2.5, 0), [27, 2.5, 30], dark ? '#334155' : '#cbd5e1')
  scene.box(V(1, -2.45, 0), [27, 2.5, 11], dark ? '#a16207' : '#c99a5b')
  const floorShadow = Array.from({ length: 28 }, (_, i) => V(1 + Math.cos((i / 28) * 2 * Math.PI) * (14 + 4 * s), 0.05, Math.sin((i / 28) * 2 * Math.PI) * (13 + 3 * s)))
  scene.push(1000, ['polygon', { points: pointsOf(floorShadow), fill: dark ? 'rgba(0,0,0,.6)' : 'rgba(15,23,42,.25)', filter: 'url(#pip-blur)' }])

  // The body leans forward as the hips go back and squashes onto the feet at the bottom
  const lean = rad(3 + 19 * s - 1.5 * breath)
  const up = V(Math.sin(lean), Math.cos(lean), 0)
  const fwd = V(Math.cos(lean), -Math.sin(lean), 0)
  const back = mul(fwd, -1)
  const squash = 1 - 0.09 * s + 0.02 * breath
  const widen = 1 + 0.07 * s
  const body = V(-2.5 * s, 16.5 * squash + 0.9, 0)
  const contact = Array.from({ length: 24 }, (_, i) => V(body.x + 2 + Math.cos((i / 24) * 2 * Math.PI) * 11 * widen, 0.9, Math.sin((i / 24) * 2 * Math.PI) * 10 * widen))
  scene.push(900, ['polygon', { points: pointsOf(contact), fill: dark ? 'rgba(0,0,0,.55)' : 'rgba(15,23,42,.3)', filter: 'url(#pip-blur)' }])

  // Webbed feet: flat orange paddles, splayed outwards, from under the belly
  for (const side of [1, -1]) {
    const turn = rad(20 * side)
    const fx = V(Math.cos(turn), 0, Math.sin(turn))
    const fz = V(-Math.sin(turn), 0, Math.cos(turn))
    const heel = V(6, 0, 5.4 * side)
    const at = (x: number, z: number, y = 0.7) => add(heel, mul(fx, x), mul(fz, z), V(0, y, 0))
    // a narrow heel, then three rounded toes joined by webbing along the front
    const outline = [at(-1.5, -1.6), at(3, -3.2), at(7.6, -4.6), at(9.2, -3.9), at(8, -2.2), at(9.6, -1), at(10, 0), at(9.6, 1), at(8, 2.2), at(9.2, 3.9), at(7.6, 4.6), at(3, 3.2), at(-1.5, 1.6), at(-2.4, 0)]
    const toeLine = (z1: number, x2: number, z2: number, stroke: string, width: number): SvgNode => ['polyline', { points: pointsOf([at(1.5, z1), at(x2, z2)]), stroke, 'stroke-width': width, 'stroke-linecap': 'round', fill: 'none' }]
    scene.push(depth(heel) - 40, ['g', {}, [
      ['polygon', { points: pointsOf(outline.map((p) => add(p, V(0, -1.1, 0)))), fill: '#9a3412' }],
      ['polygon', { points: pointsOf(outline), fill: '#f97316', stroke: '#c2410c', 'stroke-width': 0.35, 'stroke-linejoin': 'round' }],
      toeLine(-0.8, 7.4, -2.6, '#ea580c', 0.5),
      toeLine(0, 8.4, 0, '#ea580c', 0.5),
      toeLine(0.8, 7.4, 2.6, '#ea580c', 0.5),
      ['polyline', { points: pointsOf([at(0, -1.2), at(5, -2.6)]), stroke: '#fdba74', 'stroke-width': 0.6, 'stroke-linecap': 'round', fill: 'none', opacity: 0.8 }],
    ]])
  }

  // Tail, body and white belly
  scene.ellipsoid(add(body, mul(back, 11), mul(up, -12)), [fwd, up, Z], [4.5, 2.2, 3.4], 'navy', { bias: 1 })
  scene.ellipsoid(body, [fwd, up, Z], [13.5 * widen, 16.5 * squash, 14 * widen], 'navy', { rim: true })
  scene.ellipsoid(add(body, mul(fwd, 5.5), mul(up, -2)), [fwd, up, Z], [9.5 * widen, 13.5 * squash, 11 * widen], 'white', { bias: -9 })

  // The head nods a little less than the body leans
  const nod = rad(-2 + 16 * s)
  const hup = V(Math.sin(nod), Math.cos(nod), 0)
  const hfw = V(Math.cos(nod), -Math.sin(nod), 0)
  const head = add(body, mul(up, 16.5 * squash), mul(fwd, 1.5))
  const hd = depth(head)
  scene.ellipsoid(head, [hfw, hup, Z], [11.5, 11, 11.5], 'navy', { rim: true, bias: -1 })
  scene.ellipsoid(add(head, mul(hfw, 5.2), mul(hup, -1.2)), [hfw, hup, Z], [7, 8, 9], 'white', { bias: -7 })

  // Eyes: round and shiny, squeezed into > < while pushing, a quick blink at the top. Cheeks blush.
  for (const side of [1, -1]) {
    const eye = add(head, mul(hfw, 10.6), mul(hup, 1.6), V(0, 0, 4.3 * side))
    if (depth(eye) > hd) continue // round the back, out of sight
    const [x, y] = project(eye)
    const ink = { fill: 'none', stroke: '#0f172a', 'stroke-width': 0.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }
    const squeezed = side > 0 ? `M${fmt(x - 1.6)} ${fmt(y - 1.3)} L${fmt(x + 1.2)} ${fmt(y)} L${fmt(x - 1.6)} ${fmt(y + 1.3)}` : `M${fmt(x + 1.6)} ${fmt(y - 1.3)} L${fmt(x - 1.2)} ${fmt(y)} L${fmt(x + 1.6)} ${fmt(y + 1.3)}`
    scene.push(hd - 30, pushing
      ? ['path', { d: squeezed, ...ink }]
      : blink
        ? ['path', { d: `M${fmt(x - 1.6)} ${fmt(y)} Q${fmt(x)} ${fmt(y + 1)} ${fmt(x + 1.6)} ${fmt(y)}`, ...ink }]
        : ['g', {}, [
            ['ellipse', { cx: fmt(x), cy: fmt(y), rx: 1.55, ry: 1.9, fill: '#0f172a' }],
            ['circle', { cx: fmt(x + 0.55), cy: fmt(y - 0.7), r: 0.6, fill: '#fff' }],
            ['circle', { cx: fmt(x - 0.5), cy: fmt(y + 0.6), r: 0.28, fill: '#fff' }],
          ]])
    const cheek = add(head, mul(hfw, 9.2), mul(hup, -2.6), V(0, 0, 7.3 * side))
    if (depth(cheek) < hd) {
      const [cx, cy] = project(cheek)
      scene.push(hd - 29, ['ellipse', { cx: fmt(cx), cy: fmt(cy), rx: 2.3, ry: 1.3, fill: '#fb7185', opacity: pushing ? 0.85 : 0.5 }])
    }
  }

  // Beak, open a little while pushing
  scene.ellipsoid(add(head, mul(hfw, 11.6), mul(hup, -1.2)), [hfw, hup, Z], [3.2, 1.5, 2.3], 'orange', { bias: -30 })
  if (pushing) {
    const [bx, by] = project(add(head, mul(hfw, 12.4), mul(hup, -1.9)))
    scene.push(hd - 31, ['path', { d: `M${fmt(bx - 1.2)} ${fmt(by)} q1.2 .9 2.4 0`, fill: 'none', stroke: '#9a3412', 'stroke-width': 0.5, 'stroke-linecap': 'round' }])
  }

  // A green headband round the front of the head, and three feathers on top that sway
  const band: Vec[] = []
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * 2 * Math.PI
    const p = add(head, mul(hup, 4.6), mul(hfw, Math.cos(t) * 10.9), V(0, 0, Math.sin(t) * 10.9))
    if (depth(p) < hd + 1.5) band.push(p)
  }
  band.sort((p, q) => Math.atan2(p.z, dot(sub(p, head), hfw)) - Math.atan2(q.z, dot(sub(q, head), hfw)))
  scene.push(hd - 8, ['polyline', { points: pointsOf(band), fill: 'none', stroke: '#10b981', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }])
  scene.push(hd - 8.1, ['polyline', { points: band.map((p) => { const [x, y] = project(p); return `${fmt(x)},${fmt(y - 0.7)}` }).join(' '), fill: 'none', stroke: '#6ee7b7', 'stroke-width': 0.7, 'stroke-linecap': 'round', opacity: 0.8 }])
  const crown = add(head, mul(hup, 10.5))
  const sway = Math.sin(u * Math.PI * 4) * (pushing ? 2 : 0.8)
  for (const [dz, h, tilt] of [[-1.6, 3.5, -2], [0, 4.8, -0.5], [1.6, 3.4, 1]]) {
    const a = add(crown, V(0, 0, dz))
    const [ax, ay] = project(a)
    const [bx, by] = project(add(a, mul(hup, h), mul(hfw, tilt + sway * 0.4)))
    scene.push(hd + 2, ['path', { d: `M${fmt(ax)} ${fmt(ay)} Q${fmt((ax + bx) / 2 + 1)} ${fmt((ay + by) / 2)} ${fmt(bx)} ${fmt(by)}`, fill: 'none', stroke: '#26365a', 'stroke-width': 1.5, 'stroke-linecap': 'round' }])
  }

  // The barbell across the upper back, dipping a little at the bottom
  const bar = add(body, mul(up, 12 * squash), mul(back, 9.5), V(0, u > 0.44 && u < 0.56 ? -0.8 : 0, 0))
  scene.tube(add(bar, V(0, 0, -33)), add(bar, V(0, 0, 33)), 1.1, 'steel')
  for (const side of [1, -1]) {
    scene.plate(add(bar, V(0, 0, 25 * side)), 10.5, 2.6, 'plate')
    scene.plate(add(bar, V(0, 0, 28 * side)), 7.5, 2, 'plate2')
    scene.tube(add(bar, V(0, 0, 30 * side)), add(bar, V(0, 0, 31.5 * side)), 1.4, 'steel')
  }

  // Flippers reach up and back to hold the bar
  for (const side of [1, -1]) {
    const shoulder = add(body, mul(up, 6 * squash), V(0, 0, 12.5 * side))
    const hand = add(bar, V(0, 0, 13 * side))
    const along = norm(sub(hand, shoulder))
    const flat = norm(cross(along, Z))
    const length = Math.hypot(hand.x - shoulder.x, hand.y - shoulder.y, hand.z - shoulder.z)
    scene.ellipsoid(add(mul(add(shoulder, hand), 0.5), mul(back, 0.5)), [along, flat, norm(cross(along, flat))], [length / 2 + 2.2, 4.2, 1.8], 'navy', { rim: true, bias: side > 0 ? -4 : 4 })
  }

  // A sweat drop flies off once the rep is done
  if (u > REP_DONE_AT) {
    const k = (u - REP_DONE_AT) / (1 - REP_DONE_AT)
    const [x, y] = project(add(head, mul(hup, 9 + k * 8), mul(hfw, 6 + k * 10)))
    scene.push(-1000, ['path', { d: `M${fmt(x)} ${fmt(y - 2.6)} q2.2 2.8 0 4.6 q-2.2-1.8 0-4.6z`, fill: '#7dd3fc', stroke: '#0284c7', 'stroke-width': 0.3, opacity: fmt(1 - k) }])
  }

  return scene.sorted()
}

const SVG_NS = 'http://www.w3.org/2000/svg'

export function toSvgNode([tag, attrs, kids]: SvgNode): SVGElement {
  const element = document.createElementNS(SVG_NS, tag)
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value))
  for (const kid of kids ?? []) element.appendChild(toSvgNode(kid))
  return element
}
