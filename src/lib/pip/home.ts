// Pip's home, the sign-in wake-up screen: a little room with a cup on a side table, the paper on a
// stool and a plant with its watering can. Tap one and Pip waddles over and drinks, reads or waters
// the plant (which grows a leaf), then waddles back. With nothing to do, Pip wonders "What should I
// do now?" and points at each thing in turn. PipHomeWorld keeps where Pip is and what Pip is doing;
// step() moves time on and draw() gives the picture, like the other Pip scenes.
import type { SvgNode } from '../penguinRig'
import {
  add, blinking, clamp, cross, depth, drawPip, ease, fmt, len, lerp, lerpV, mul, norm, pointsOf, project, sub, V, X, Y, Z,
  PipScene, type PipPose, type Vec,
} from './rig'

export type Chore = 'drink' | 'read' | 'water'
export type Action = Chore | 'hop'
export const CHORES: Chore[] = ['drink', 'read', 'water']

const ROOM = 48
const WALL = 40
// Pip is drawn smaller than in the other scenes, so the room feels roomy
const PIP_SCALE = 0.6
const HOME = V(2, 0, 4)
const HOME_FACE = Math.PI / 4 // in the middle, facing you
// Where each thing is, and where Pip stands to use it (on the side where you still see Pip's face)
const PROPS: Record<Chore, { at: Vec; spot: Vec; face: number }> = {
  drink: { at: V(-30, 0, 10), spot: V(-30, 0, -4), face: Math.PI / 2 },
  water: { at: V(10, 0, -30), spot: V(-4, 0, -30), face: 0 },
  read: { at: V(30, 0, 10), spot: V(13, 0, 10), face: 0 },
}
const SPEED = 26 // room units a second
const ACT_MS: Record<Action, number> = { drink: 3200, read: 3800, water: 3400, hop: 900 }
// Pip wonders what to do at the start, and again after this long with nothing to do
const BORED_MS = 8000
const HINT_ORDER: (Chore | null)[] = ['drink', 'read', 'water', null]

// The whole room in view: the SVG's viewBox, and where a 3D point lands in it as a percentage, to put
// the tap targets and the thought bubble over the drawing
const corners = [V(-ROOM, 0, -ROOM), V(ROOM, 0, -ROOM), V(-ROOM, 0, ROOM), V(ROOM, 0, ROOM), V(-ROOM, WALL, -ROOM), V(ROOM, WALL, -ROOM), V(-ROOM, WALL, ROOM), V(ROOM, -4, ROOM), V(ROOM, -4, -ROOM), V(-ROOM, -4, ROOM)].map(project)
const minX = Math.min(...corners.map((c) => c[0])) - 2
const maxX = Math.max(...corners.map((c) => c[0])) + 2
const minY = Math.min(...corners.map((c) => c[1])) - 2
const maxY = Math.max(...corners.map((c) => c[1])) + 2
export const HOME_VIEWBOX = `${fmt(minX)} ${fmt(minY)} ${fmt(maxX - minX)} ${fmt(maxY - minY)}`
export function placeOf(p: Vec) {
  const [x, y] = project(p)
  return { left: `${((x - minX) / (maxX - minX)) * 100}%`, top: `${((y - minY) / (maxY - minY)) * 100}%` }
}
// Where the tap targets sit over the things (and how big, in % of the picture)
export const TARGETS: Record<Chore, { at: Vec; width: number; height: number }> = {
  drink: { at: add(PROPS.drink.at, V(0, 12, 0)), width: 18, height: 26 },
  read: { at: add(PROPS.read.at, V(0, 7, 0)), width: 18, height: 22 },
  water: { at: add(PROPS.water.at, V(0, 12, 0)), width: 18, height: 30 },
}

type State = {
  mode: 'idle' | 'walk' | 'act' | 'back'
  t: number
  kind?: Action
  to?: Vec
  face?: number
  grew?: boolean
  spawn?: number
}

// Turns angle a towards b by the fraction k, the short way round
function turnTo(a: number, b: number, k: number) {
  const d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI
  return a + d * k
}

export class PipHomeWorld {
  pos = HOME
  h = HOME_FACE
  state: State = { mode: 'idle', t: 0 }
  clock = 0
  private lastWave = 0
  private idleSince = 0
  private tapped = false
  private drops: { t: number; seed: number }[] = []
  private leaves = 3
  private cupOn = true
  private paperOn = true
  private canOn = true
  readonly reduced: boolean
  private onDone: (chore: Chore) => void

  // reduced: members who asked for less motion; Pip appears at each thing instead of walking there.
  // onDone: told when Pip has finished a chore, for the card.
  constructor(reduced: boolean, onDone: (chore: Chore) => void) {
    this.reduced = reduced
    this.onDone = onDone
  }

  // Walking to something or doing it: the page waits for Pip to finish before it opens
  get busy() {
    return this.state.mode === 'walk' || this.state.mode === 'act'
  }

  get hinting() {
    return this.state.mode === 'idle' && (!this.tapped || this.clock - this.idleSince > BORED_MS)
  }

  // The thing Pip points at right now, while wondering what to do
  get pointingAt(): Chore | null {
    if (!this.hinting || this.reduced) return null
    const t = this.tapped ? this.clock - this.idleSince - BORED_MS : this.clock
    return HINT_ORDER[Math.floor(Math.max(t - 600, 0) / 1700) % HINT_ORDER.length]
  }

  go(kind: Action) {
    if (this.state.mode !== 'idle') return
    this.tapped = true
    if (kind === 'hop') {
      this.state = { mode: 'act', kind, t: 0 }
      return
    }
    const prop = PROPS[kind]
    if (this.reduced) {
      this.pos = prop.spot
      this.h = prop.face
      this.state = { mode: 'act', kind, t: 0 }
      return
    }
    this.state = { mode: 'walk', kind, t: 0, to: prop.spot, face: prop.face }
  }

  private backHome() {
    this.state = { mode: 'idle', t: 0 }
    this.lastWave = this.clock
    this.idleSince = this.clock
  }

  // Moves time on by dt milliseconds
  step(dt: number) {
    this.clock += dt
    const state = this.state
    state.t += dt
    if ((state.mode === 'walk' || state.mode === 'back') && state.to && state.face !== undefined) {
      const d = sub(V(state.to.x, 0, state.to.z), V(this.pos.x, 0, this.pos.z))
      const dist = len(d)
      if (dist < 0.5) {
        this.pos = V(state.to.x, 0, state.to.z)
        this.h = turnTo(this.h, state.face, clamp(dt / 120))
        if (Math.abs(turnTo(this.h, state.face, 1) - this.h) < 0.05) {
          if (state.mode === 'walk') this.state = { mode: 'act', kind: state.kind, t: 0 }
          else this.backHome()
        }
      } else {
        const dir = mul(d, 1 / dist)
        this.pos = add(this.pos, mul(dir, Math.min(dist, (SPEED * dt) / 1000)))
        this.h = turnTo(this.h, Math.atan2(dir.z, dir.x), clamp(dt / 110))
      }
    } else if (state.mode === 'act' && state.kind && state.t >= ACT_MS[state.kind]) {
      const kind = state.kind
      if (kind === 'hop') {
        this.state = { mode: 'idle', t: 0 }
        this.idleSince = this.clock
      } else {
        this.onDone(kind)
        if (this.reduced) {
          this.pos = HOME
          this.h = HOME_FACE
          this.backHome()
        } else this.state = { mode: 'back', t: 0, to: HOME, face: HOME_FACE }
      }
    }
    if (this.state.mode === 'idle') {
      const k = this.pointingAt
      const want = k ? Math.atan2(PROPS[k].at.z - this.pos.z, PROPS[k].at.x - this.pos.x) : HOME_FACE
      this.h = turnTo(this.h, want, clamp(dt / 140))
    }
    // drops of water fall while Pip pours
    this.drops = this.drops.filter((drop) => (drop.t += dt) < 700)
    const now = this.state
    if (now.mode === 'act' && now.kind === 'water' && now.t > 800 && now.t < 2500) {
      now.spawn = (now.spawn ?? 0) + dt
      if (now.spawn > 45) {
        now.spawn = 0
        this.drops.push({ t: 0, seed: Math.random() })
      }
    }
  }

  draw(dark: boolean): SvgNode[] {
    const scene = new PipScene(dark)
    const clock = this.clock
    const state = this.state
    const o: PipPose = { pos: this.pos, h: this.h, t: clock, arms: {}, feet: [0, 0, 0, 0], eyes: 'open', blush: 0.5 }
    const blink = blinking(clock, 3700)
    if (blink) o.eyes = 'closed'

    const walking = (state.mode === 'walk' || state.mode === 'back') && state.to && len(sub(V(state.to.x, 0, state.to.z), this.pos)) > 0.5
    if (walking) {
      // a waddle: rock side to side, little hops, flippers out
      const ph = (clock / 1000) * Math.PI * 3.2
      o.roll = Math.sin(ph) * 0.14
      o.bob = Math.abs(Math.sin(ph)) * 1.2
      o.feet = [Math.max(0, Math.sin(ph)) * 2.2, Math.max(0, -Math.sin(ph)) * 2.2, Math.sin(ph) * 2.5, -Math.sin(ph) * 2.5]
      o.arms = { 1: V(0.1, -1, 0.9 + Math.sin(ph) * 0.25), [-1]: V(0.1, -1, 0.9 - Math.sin(ph) * 0.25) }
      o.feather = 2
    } else if (state.mode === 'idle') {
      o.bob = Math.sin(clock / 500) * 0.25
      const w = clock - this.lastWave
      if (this.pointingAt) {
        o.arms = { 1: norm(V(1, 0.45, 0.15)) }
        o.nod = -0.05
        this.lastWave = clock
      } else if (w > 2500 && w < 4300 && !this.hinting) {
        // a wave every few seconds
        const up = Math.sin(Math.min((w - 2500) / 1800, 1) * Math.PI)
        o.arms = { [-1]: norm(V(0.3, lerp(-1, 1.1, up), lerp(0.45, 0.9, up) + Math.sin(w / 90) * 0.35 * up)) }
        o.eyes = blink ? 'closed' : up > 0.3 ? 'happy' : 'open'
        o.roll = Math.sin(w / 180) * 0.04 * up
      }
      if (w > 6000) this.lastWave = clock
    }

    let held: 'cup' | 'paper' | 'can' | null = null
    if (state.mode === 'act' && state.kind) {
      const t = state.t
      const T = ACT_MS[state.kind]
      if (state.kind === 'hop') {
        const u = t / T
        o.bob = Math.sin(u * Math.PI) * 9
        o.squash = u < 0.12 || u > 0.88 ? 0.92 : 1.04
        o.eyes = 'happy'
        o.arms = { 1: V(0.2, 0.3, 1), [-1]: V(0.2, 0.3, 1) }
        o.blush = 0.85
      }
      if (state.kind === 'drink') {
        // reach, sip sip sip, put it back, a happy wiggle
        const reach = ease(t / 500) * (1 - ease((t - 2500) / 450))
        o.arms = { 1: norm(lerpV(V(0.1, -1, 0.45), V(1, 0.35, -0.1), reach)) }
        if (reach > 0.6) {
          held = 'cup'
          this.cupOn = false
        } else if (t > 2400) this.cupOn = true
        if (t > 650 && t < 2450) {
          o.eyes = 'closed'
          o.blush = 0.85
          o.nod = -0.12 + Math.sin((t - 650) / 180) * 0.04
          o.beak = 0.4
        }
        if (t > 2950) {
          o.eyes = 'happy'
          o.roll = Math.sin((t - 2950) / 50) * 0.06
        }
      }
      if (state.kind === 'read') {
        // pick it up, read along the lines, turn the page, put it down
        const up = ease(t / 500) * (1 - ease((t - 3200) / 450))
        const lifted = norm(lerpV(V(0.1, -1, 0.45), V(1, -0.15, -0.35), up))
        o.arms = { 1: lifted, [-1]: lifted }
        if (up > 0.5) {
          held = 'paper'
          this.paperOn = false
        } else if (t > 3000) this.paperOn = true
        o.nod = 0.12 * up
        if (t > 600 && t < 3100) {
          o.look = [lerp(-1, 1, ((t - 600) % 900) / 900), 0]
          if (t > 1800 && t < 2200) o.look = [0, 0]
        }
        if (t > 3500) o.eyes = 'happy'
      }
      if (state.kind === 'water') {
        // lift the can, tip it, the plant grows a leaf, put it down
        const up = ease(t / 500) * (1 - ease((t - 2800) / 400))
        o.arms = { 1: norm(lerpV(V(0.1, -1, 0.45), V(1, 0.05, 0.1), up)) }
        if (up > 0.5) {
          held = 'can'
          this.canOn = false
        } else if (t > 2700) this.canOn = true
        if (t > 1700 && !state.grew) {
          state.grew = true
          this.leaves = Math.min(this.leaves + 1, 9)
        }
        if (t > 1700 && t < 2600) {
          o.eyes = 'happy'
          o.blush = 0.8
        }
      }
    }

    this.room(scene)
    const start = scene.size
    const rig = drawPip(scene, o)
    if (held === 'paper') {
      // two pages held up in front of the face; the left one turns over once
      const c = add(rig.headC, mul(rig.hf, 11), mul(rig.hup, -13))
      const u = rig.hup
      const t = state.t
      const flip = t > 1800 && t < 2300 ? Math.sin(((t - 1800) / 500) * Math.PI) : 0
      for (const [sgn, ang] of [[1, 0], [-1, flip * Math.PI * 0.9]]) {
        const out = add(mul(rig.side, Math.cos(ang) * sgn), mul(rig.hf, -Math.sin(ang)))
        const q = [c, add(c, mul(out, 10)), add(c, mul(out, 10), mul(u, 12.5)), add(c, mul(u, 12.5))]
        scene.push(depth(c) - 20 - (sgn < 0 ? 0.5 : 0), ['g', {}, [
          ['polygon', { points: pointsOf(q), fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 0.35 }],
          ...[3, 5, 7, 9, 11].map((yy): SvgNode => ['polyline', { points: pointsOf([add(q[0], mul(sub(q[1], q[0]), 0.15), mul(u, yy)), add(q[0], mul(sub(q[1], q[0]), 0.85), mul(u, yy))]), stroke: '#cbd5e1', 'stroke-width': 0.6 }]),
        ]])
      }
    }
    // Pip (and the paper) drawn life size, then shrunk around the spot where Pip stands
    const [px, py] = project(this.pos)
    scene.wrap(start, `translate(${fmt(px)} ${fmt(py)}) scale(${PIP_SCALE}) translate(${fmt(-px)} ${fmt(-py)})`, depth(this.pos), PIP_SCALE)
    // the cup and the can are drawn at their real size, where Pip's (shrunk) flipper is
    const toWorld = (p: Vec) => add(this.pos, mul(sub(p, this.pos), PIP_SCALE))
    const hand = toWorld(rig.hands[1].p)
    if (held === 'cup') {
      const beak = toWorld(add(rig.headC, mul(rig.hf, 12), mul(rig.hup, -1.4)))
      this.cup(scene, add(hand, mul(rig.fwd, 0.8), V(0, 0.8, 0)), rig.hands[1].near ? -14 * PIP_SCALE : 3, beak)
    }
    if (held === 'can') {
      const soil = add(PROPS.water.at, V(0, 11, 0))
      const toPlant = sub(soil, hand)
      const pouring = state.t > 700 && state.t < 2500
      const mid = lerpV(hand, soil, 0.5)
      const tip = this.can(scene, V(mid.x, soil.y + 5.5, mid.z), Math.atan2(toPlant.z, toPlant.x), pouring ? 0.6 : 0, -30)
      for (const drop of this.drops) {
        const k = drop.t / 700
        const p = V(lerp(tip.x, soil.x + (drop.seed - 0.5) * 3, k), lerp(tip.y, soil.y, k * k), lerp(tip.z, soil.z + (drop.seed - 0.5) * 3, k))
        const [x, y] = project(p)
        scene.push(Math.min(depth(p), depth(soil)) - 31, ['ellipse', { cx: fmt(x), cy: fmt(y), rx: 0.8, ry: 1.2, fill: '#38bdf8', stroke: '#0284c7', 'stroke-width': 0.2, opacity: fmt(1 - k * 0.3) }])
      }
    }
    return scene.nodes()
  }

  private room(scene: PipScene) {
    const dark = scene.dark
    const tm = this.clock
    // the floor: boards, and a round rug in the middle
    scene.box(V(0, -2, 0), X, Y, Z, [ROOM, 2, ROOM], dark ? '#3f3f46' : '#e7d3b5', 3000)
    for (let i = -ROOM + 12; i < ROOM; i += 12) scene.line([V(i, 0.02, -ROOM), V(i, 0.02, ROOM)], { stroke: dark ? 'rgba(0,0,0,.35)' : 'rgba(120,80,40,.18)', 'stroke-width': 0.4 }, 2990)
    const rug = Array.from({ length: 40 }, (_, i) => {
      const t = (i / 40) * 2 * Math.PI
      return V(HOME.x + Math.cos(t) * 26, 0.05, HOME.z + Math.sin(t) * 22)
    })
    scene.poly(rug, { fill: dark ? '#134e4a' : '#a7f3d0', stroke: dark ? '#0f766e' : '#6ee7b7', 'stroke-width': 1.2 }, 2980)
    scene.poly(rug.map((p) => V(HOME.x + (p.x - HOME.x) * 0.72, 0.06, HOME.z + (p.z - HOME.z) * 0.72)), { fill: 'none', stroke: dark ? '#0f766e' : '#34d399', 'stroke-width': 0.6, 'stroke-dasharray': '2 1.5' }, 2979)
    // two walls, each with a skirting board
    const wallStroke = { stroke: 'rgba(0,0,0,.08)', 'stroke-width': 0.3 }
    scene.poly([V(-ROOM, 0, -ROOM), V(-ROOM, WALL, -ROOM), V(-ROOM, WALL, ROOM), V(-ROOM, 0, ROOM)], { fill: dark ? '#1e293b' : '#f1f5f9', ...wallStroke }, 5000)
    scene.poly([V(-ROOM, 0, -ROOM), V(-ROOM, WALL, -ROOM), V(ROOM, WALL, -ROOM), V(ROOM, 0, -ROOM)], { fill: dark ? '#273449' : '#e2e8f0', ...wallStroke }, 5001)
    scene.poly([V(-ROOM + 0.1, 0, -ROOM), V(-ROOM + 0.1, 3, -ROOM), V(-ROOM + 0.1, 3, ROOM), V(-ROOM + 0.1, 0, ROOM)], { fill: dark ? '#334155' : '#cbd5e1' }, 4990)
    scene.poly([V(-ROOM, 0, -ROOM + 0.1), V(-ROOM, 3, -ROOM + 0.1), V(ROOM, 3, -ROOM + 0.1), V(ROOM, 0, -ROOM + 0.1)], { fill: dark ? '#3b4a63' : '#d6dee8' }, 4991)
    // a window on the right wall, with the morning sun (or the moon) slowly coming up
    const [wx0, wx1, wy0, wy1, wz] = [-14, 14, 14, 34, -ROOM + 0.2]
    scene.poly([V(wx0 - 1.5, wy0 - 1.5, wz), V(wx0 - 1.5, wy1 + 1.5, wz), V(wx1 + 1.5, wy1 + 1.5, wz), V(wx1 + 1.5, wy0 - 1.5, wz)], { fill: dark ? '#475569' : '#ffffff', stroke: 'rgba(0,0,0,.15)', 'stroke-width': 0.3 }, 4980)
    const glass = [V(wx0, wy0, wz + 0.1), V(wx0, wy1, wz + 0.1), V(wx1, wy1, wz + 0.1), V(wx1, wy0, wz + 0.1)]
    const [sx, sy] = project(V(4, 18 + Math.min(tm / 9000, 1) * 8, wz + 0.2))
    scene.push(4979, ['g', {}, [
      ['clipPath', { id: 'pip-window' }, [['polygon', { points: pointsOf(glass) }]]],
      ['polygon', { points: pointsOf(glass), fill: dark ? '#1e3a8a' : 'url(#pip-sky)' }],
      ['g', { 'clip-path': 'url(#pip-window)' }, [
        ['circle', { cx: fmt(sx), cy: fmt(sy), r: 5.5, fill: dark ? '#e2e8f0' : '#facc15', opacity: dark ? 0.9 : 1 }],
        ['circle', { cx: fmt(sx), cy: fmt(sy), r: 8.5, fill: dark ? '#e2e8f0' : '#fde047', opacity: 0.25 }],
      ]],
    ]])
    const bar = { stroke: dark ? '#475569' : '#fff', 'stroke-width': 1.2 }
    scene.line([V(0, wy0, wz + 0.3), V(0, wy1, wz + 0.3)], bar, 4978)
    scene.line([V(wx0, (wy0 + wy1) / 2, wz + 0.3), V(wx1, (wy0 + wy1) / 2, wz + 0.3)], bar, 4978)
    // a little picture on the left wall: a dumbbell, of course
    const fx = -ROOM + 0.2
    scene.poly([V(fx, 18, -6), V(fx, 30, -6), V(fx, 30, 8), V(fx, 18, 8)], { fill: dark ? '#0f172a' : '#fff', stroke: dark ? '#64748b' : '#94a3b8', 'stroke-width': 1 }, 4970)
    scene.line([V(fx + 0.1, 24, -2), V(fx + 0.1, 24, 4)], { stroke: '#10b981', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, 4969)
    for (const z of [-2.5, 4.5]) scene.line([V(fx + 0.1, 22, z), V(fx + 0.1, 26, z)], { stroke: '#10b981', 'stroke-width': 2, 'stroke-linecap': 'round' }, 4968)

    // the side table with the cup
    const table = PROPS.drink.at
    scene.box(add(table, V(0, 6, 0)), X, Y, Z, [1.4, 6, 1.4], dark ? '#78350f' : '#a16207')
    scene.box(add(table, V(0, 12.6, 0)), X, Y, Z, [8, 0.7, 8], dark ? '#92400e' : '#ca8a04', -1)
    scene.box(add(table, V(0, 0.6, 0)), X, Y, Z, [4, 0.6, 4], dark ? '#78350f' : '#a16207', 2)
    if (this.cupOn) this.cup(scene, add(table, V(1, 16.2, 1)), 0)
    // the stool with the paper
    const stool = PROPS.read.at
    scene.box(add(stool, V(0, 4.5, 0)), X, Y, Z, [6, 4.5, 6], dark ? '#64748b' : '#94a3b8')
    if (this.paperOn) {
      scene.box(add(stool, V(0, 9.3, 0)), norm(V(1, 0, 0.25)), Y, norm(V(-0.25, 0, 1)), [4.6, 0.3, 6.2], '#f1f5f9', -2, 'rgba(15,23,42,.25)')
      for (const k of [-3, -1.5, 0, 1.5]) scene.line([add(stool, V(-2.5, 9.7, k)), add(stool, V(2.5, 9.7, k + 1.2))], { stroke: '#94a3b8', 'stroke-width': 0.5 }, depth(stool) - 3)
    }
    // the plant in its pot, with the watering can beside it
    const pot = PROPS.water.at
    scene.box(add(pot, V(0, 5, 0)), X, Y, Z, [5, 5, 5], '#c2410c')
    scene.box(add(pot, V(0, 10.2, 0)), X, Y, Z, [5.6, 0.6, 5.6], '#9a3412', -1)
    const base = add(pot, V(0, 10.8, 0))
    for (let i = 0; i < this.leaves; i++) {
      const a = i * 2.4 + 0.3
      const sway = Math.sin(tm / 700 + i) * 0.06
      const dir = norm(V(Math.cos(a) * 0.8, 1.1 + sway, Math.sin(a) * 0.8))
      const side = norm(cross(dir, Y))
      scene.ellipsoid(add(base, mul(dir, 4 + i * 1.7)), [dir, side, norm(cross(dir, side))], [4.5, 2.4, 0.9], 'leaf', { bias: -2 - i * 0.1 })
    }
    scene.line([base, add(base, V(0, 4 + this.leaves * 1.7 * 0.8, 0))], { stroke: '#15803d', 'stroke-width': 0.9, 'stroke-linecap': 'round' }, depth(base) - 1.5)
    if (this.canOn) this.can(scene, add(pot, V(9, 3.4, 6)), Math.PI * 0.75, 0, 0)
    // soft shadows under the furniture
    for (const [c, r] of [[table, 7], [stool, 8], [pot, 7]] as const) {
      const ring = Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * 2 * Math.PI
        return V(c.x + Math.cos(a) * r, 0.08, c.z + Math.sin(a) * r)
      })
      scene.poly(ring, { fill: dark ? 'rgba(0,0,0,.5)' : 'rgba(15,23,42,.18)', filter: 'url(#pip-blur)' }, 2970)
    }
  }

  // A green cup with a striped straw, bent towards aim (Pip's beak) when Pip holds it
  private cup(scene: PipScene, c: Vec, bias: number, aim?: Vec) {
    scene.ellipsoid(c, [X, Y, Z], [2.4, 3.2, 2.4], 'cup', { bias })
    const top = add(c, V(0, 2.6, 0))
    const end = aim ? add(top, mul(norm(sub(aim, top)), Math.min(len(sub(aim, top)), 5.5))) : add(top, mul(norm(V(-0.5, 1, 0.4)), 4.5))
    const straw = [add(c, V(0, 1, 0)), end]
    scene.line(straw, { stroke: '#f8fafc', 'stroke-width': 0.9, 'stroke-linecap': 'round' }, depth(c) + bias - 0.5)
    scene.line(straw, { stroke: '#fb7185', 'stroke-width': 0.9, 'stroke-dasharray': '.8 .8', 'stroke-linecap': 'round' }, depth(c) + bias - 0.4)
  }

  // A little blue watering can; yaw is which way the spout points, tilt tips it to pour. Gives back
  // the spout's tip, where the water comes out.
  private can(scene: PipScene, c: Vec, yaw: number, tilt: number, bias: number) {
    const f = V(Math.cos(yaw), 0, Math.sin(yaw))
    const s = V(-Math.sin(yaw), 0, Math.cos(yaw))
    const fw = norm(add(mul(f, Math.cos(tilt)), mul(Y, -Math.sin(tilt))))
    const up = norm(cross(s, fw))
    scene.ellipsoid(c, [fw, up, s], [4.6, 4, 3.2], 'can', { bias })
    const spout = add(c, mul(fw, 3.5), mul(up, -0.5))
    const tip = add(spout, mul(fw, 6), mul(up, 4))
    scene.line([spout, tip], { stroke: '#0284c7', 'stroke-width': 1.3, 'stroke-linecap': 'round' }, depth(c) + bias - 1)
    scene.line([add(c, mul(fw, -2), mul(up, 2.4)), add(c, mul(fw, -3.6), mul(up, 0.2))], { stroke: '#0369a1', 'stroke-width': 0.9, 'stroke-linecap': 'round' }, depth(c) + bias - 1.1)
    return tip
  }
}
