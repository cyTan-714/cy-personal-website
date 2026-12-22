import type { Pip3dPose, Vec3 } from './pip3d'
import { toPicture } from './camera'
import { headingBeside, turnTowards } from './guide'
import { blinking, clamp, ease, mirror, mix, mix3, turned } from './move'

// Pip's home, the sign-in wake-up screen: a little room with a drink on a side table, the paper on a
// stool and a plant with its watering can. Tap one and Pip waddles over and drinks, reads or waters
// the plant (which grows), then waddles back. With nothing to do, Pip wonders "What should I do now?"
// and points at each thing in turn. The room and the things in it are pictures (public/images/pip/home);
// PipHomeWorld keeps where Pip is and what Pip is doing: step() moves time on and pose() is Pip right now.

export type Chore = 'drink' | 'read' | 'water'
export type Action = Chore | 'hop'
export const CHORES: Chore[] = ['drink', 'read', 'water']

// Places on the floor, in Pip's units (Pip is about 2 tall) from the middle of the room: how far to the
// right as we see it, and how far towards us
type Place = [right: number, near: number]
const HOME: Place = [0, 0.95]
// Where Pip stands to use each thing, and which way Pip faces there (0 is towards us)
const SPOTS: Record<Chore, { at: Place; heading: number }> = {
  drink: { at: [-1.12, 0.3], heading: -0.55 },
  read: { at: [1.1, 0.38], heading: 0.3 },
  water: { at: [-0.5, -1.6], heading: 1.4 },
}
const SPEED = 2 // units a second
const ACT_MS: Record<Action, number> = { drink: 3200, read: 3800, water: 3400, hop: 900 }
// Pip wonders what to do at the start, and again after this long with nothing to do
const BORED_MS = 8000
const HINT_ORDER: (Chore | null)[] = ['drink', 'read', 'water', null]
const MOST_GROWN = 3

// How the room pictures were drawn: this many units wide and high, looking at MIDDLE from ABOVE. Pip is
// drawn from the same angle, so the two fit together.
const WIDE = 7.75
const HIGH = 6.4
const MIDDLE = 1.2
const ABOVE = 0.46
const VIEW = 1.7
export const ROOM_RATIO = `${WIDE} / ${HIGH}`
export const PIP_WIDTH = `${((VIEW * 2) / WIDE) * 100}%`

// Where something in the room lands in the picture. up is its height above the floor.
export function placeOf([right, near]: Place, up: number) {
  const y = (up - MIDDLE) * Math.cos(ABOVE) - near * Math.sin(ABOVE)
  return { left: `${(0.5 + right / WIDE) * 100}%`, top: `${(0.5 - y / HIGH) * 100}%` }
}
// Where the tap targets sit over the things (and how big, in % of the picture)
export const TARGETS: Record<Chore, { at: Place; up: number; width: number; height: number }> = {
  drink: { at: [-2.05, 0.05], up: 0.95, width: 19, height: 26 },
  read: { at: [2.05, 0.05], up: 0.5, width: 19, height: 22 },
  water: { at: [0.9, -1.75], up: 0.75, width: 19, height: 30 },
}
const POT: Vec3 = [0.98, 0.62, -1.86] // right, up, near: the soil the water falls on

type State = { mode: 'idle' | 'walk' | 'act' | 'back'; t: number; kind?: Action; to?: Place; heading?: number; grew?: boolean }

const DOWN: Vec3 = [0.66, 0.43, 0.14] // a flipper at rest
const HOLD: Vec3 = [0.2, 0.74, 0.5] // both flippers around the cup
// Where the nearer flipper points while Pip wonders what to do
const POINT: Record<Chore, Vec3> = { drink: [-0.95, 1, 0.25], read: [0.95, 0.95, 0.25], water: [0.88, 1.24, -0.05] }

export class PipHomeWorld {
  at = HOME
  heading = 0
  grown = 0 // how many times the plant has grown, up to MOST_GROWN
  held: Chore | null = null // what Pip has picked up, so the picture of it hides
  private state: State = { mode: 'idle', t: 0 }
  private clock = 0
  private lastWave = 0
  private idleSince = 0
  private tapped = false
  private readonly reduced: boolean
  private readonly onDone: (chore: Chore) => void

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
    const spot = SPOTS[kind]
    if (this.reduced) {
      this.at = spot.at
      this.heading = spot.heading
      this.state = { mode: 'act', kind, t: 0 }
      return
    }
    this.state = { mode: 'walk', kind, t: 0, to: spot.at, heading: spot.heading }
  }

  private backHome() {
    this.state = { mode: 'idle', t: 0 }
    this.lastWave = this.clock
    this.idleSince = this.clock
  }

  private get distance() {
    const { to } = this.state
    return to ? Math.hypot(to[0] - this.at[0], to[1] - this.at[1]) : 0
  }

  // Moves time on by dt milliseconds
  step(dt: number) {
    this.clock += dt
    const state = this.state
    state.t += dt
    if ((state.mode === 'walk' || state.mode === 'back') && state.to && state.heading !== undefined) {
      const left = this.distance
      if (left < 0.02) {
        this.at = state.to
        this.heading = turnTowards(this.heading, state.heading, dt * 0.009)
        if (this.heading === state.heading) {
          if (state.mode === 'walk') this.state = { mode: 'act', kind: state.kind, t: 0 }
          else this.backHome()
        }
      } else {
        const k = Math.min(1, (SPEED * dt) / 1000 / left)
        const [dx, dy] = [state.to[0] - this.at[0], state.to[1] - this.at[1]]
        this.at = [this.at[0] + dx * k, this.at[1] + dy * k]
        this.heading = turnTowards(this.heading, Math.atan2(dx, dy), dt * 0.009)
      }
    } else if (state.mode === 'act' && state.kind && state.t >= ACT_MS[state.kind]) {
      if (state.kind === 'hop') {
        this.state = { mode: 'idle', t: 0 }
        this.idleSince = this.clock
      } else {
        this.onDone(state.kind)
        if (this.reduced) {
          this.at = HOME
          this.heading = 0
          this.backHome()
        } else this.state = { mode: 'back', t: 0, to: HOME, heading: 0 }
      }
    }
    if (this.state.mode === 'idle') {
      const thing = this.pointingAt
      this.heading = turnTowards(this.heading, thing ? headingBeside(thing === 'drink' ? -1 : 1) : 0, dt * 0.006)
    }
    // the plant grows a little while Pip waters it
    if (state.mode === 'act' && state.kind === 'water' && state.t > 1700 && !state.grew) {
      state.grew = true
      this.grown = Math.min(this.grown + 1, MOST_GROWN)
    }
  }

  pose(night: boolean): Pip3dPose {
    const { clock, state } = this
    const pose: Pip3dPose = { heading: this.heading, view: VIEW, above: ABOVE, night, closed: blinking(clock, 3700), blush: 0.6 }
    this.held = null

    if ((state.mode === 'walk' || state.mode === 'back') && this.distance > 0.02) {
      // a waddle: rock from side to side, lift each foot in turn and swing the flippers
      const s = Math.sin(clock / 100)
      const c = Math.cos(clock / 100)
      pose.roll = s * 0.1
      pose.bob = Math.abs(s) * 0.035
      pose.leftFoot = [Math.max(0, -s) * 0.13, c * 0.1, Math.max(0, -s) * 0.3]
      pose.rightFoot = [Math.max(0, s) * 0.13, -c * 0.1, Math.max(0, s) * 0.3]
      pose.leftHand = [0.7, 0.52 + s * 0.06, 0.1 - c * 0.1]
      pose.rightHand = [-0.7, 0.52 - s * 0.06, 0.1 + c * 0.1]
      return pose
    }

    if (!this.reduced) pose.squash = 1 + Math.sin(clock / 500) * 0.012 // breathing
    if (state.mode === 'act' && state.kind) this.act(pose, state.kind, state.t)
    else if (state.mode === 'idle') {
      const thing = this.pointingAt
      const w = clock - this.lastWave
      if (thing) {
        if (thing === 'drink') {
          pose.rightHand = POINT.drink
          pose.rightOut = [-0.6, -1, 0]
        } else {
          pose.leftHand = POINT[thing]
          pose.leftOut = [0.6, -1, 0]
        }
        pose.tilt = thing === 'drink' ? 0.05 : -0.05
        this.lastWave = clock
      } else if (w > 2500 && w < 4300 && !this.hinting && !this.reduced) {
        // a wave every few seconds
        const up = Math.sin(((w - 2500) / 1800) * Math.PI) ** 0.7
        pose.leftHand = mix3(DOWN, [0.84 + Math.sin(w / 90) * 0.08, 1.2, 0.16], up)
        pose.leftOut = [mix(1, 0.6, up), -up, 0]
        pose.tilt = 0.07 * up
        pose.happy = up > 0.4
      }
      if (w > 6000) this.lastWave = clock
    }
    return pose
  }

  private act(pose: Pip3dPose, kind: Action, t: number) {
    if (kind === 'hop') {
      const up = Math.sin((t / ACT_MS.hop) * Math.PI)
      pose.bob = up * 0.24
      pose.happy = true
      pose.blush = 0.95
      pose.leftHand = mix3(DOWN, [0.95, 1.05, 0.1], up)
      pose.rightHand = mirror(pose.leftHand)
      pose.leftOut = [0.6, -1, 0]
      pose.rightOut = [-0.6, -1, 0]
    }
    if (kind === 'drink') {
      // reach for the cup, bring it to the beak, sip sip sip, put it back, a happy wiggle
      const reach = ease(t / 350) * (1 - ease((t - 2750) / 250))
      const sip = ease((t - 350) / 400) * (1 - ease((t - 2350) / 400))
      pose.rightHand = mix3(mix3(mirror(DOWN), [-0.92, 0.92, 0.3], reach), mirror(HOLD), sip)
      pose.rightOut = [-1, -0.6, 0]
      pose.leftHand = mix3(DOWN, HOLD, sip)
      pose.leftOut = [1, -0.6 * sip, 0]
      if (t > 350 && t < 2750) {
        pose.prop = 'cup'
        this.held = kind
      }
      if (sip > 0.95) {
        pose.closed = true
        pose.blush = 0.95
        pose.nod = 0.1 + Math.sin(t / 180) * 0.03
      }
      if (t > 2850) {
        pose.happy = true
        pose.roll = Math.sin(t / 50) * 0.05
      }
    }
    if (kind === 'read') {
      // pick it up, read along the lines, turn the page, put it down
      const up = ease(t / 450) * (1 - ease((t - 3250) / 400))
      pose.leftHand = mix3([0.62, 0.6, 0.3], [0.4, 0.8, 0.48], up)
      pose.rightHand = mirror(pose.leftHand)
      pose.leftOut = [1, -0.6, 0]
      pose.rightOut = [-1, -0.6, 0]
      if (up > 0.4) {
        pose.prop = 'paper'
        this.held = kind
      }
      if (t > 1850 && t < 2350) pose.lit = ease((t - 1850) / 500)
      pose.nod = 0.13 * up
      if (up > 0.9) pose.look = [mix(-0.03, 0.03, ((t - 600) % 900) / 900), -0.03]
      if (t > 3500) pose.happy = true
    }
    if (kind === 'water') {
      // lift the can, tip it, the plant grows, put it down
      const up = ease(t / 450) * (1 - ease((t - 2850) / 350))
      pose.leftHand = mix3([0.55, 0.45, 0.4], [0.32, 1.18, 0.5], up)
      pose.leftOut = [1, -0.7, 0]
      pose.turn = -0.75 * up
      pose.lit = ease((t - 500) / 350) * (1 - ease((t - 2450) / 300))
      if (up > 0.4) {
        pose.prop = 'can'
        this.held = kind
      }
      if (t > 1700 && t < 2700) {
        pose.happy = true
        pose.blush = 0.9
      }
    }
  }

  // The water falling from the can into the pot, drawn on Pip's picture (size in pixels)
  extras(page: CanvasRenderingContext2D, size: number) {
    const { kind, mode, t } = this.state
    if (mode !== 'act' || kind !== 'water' || t < 750) return
    const [x, y, z] = turned([0.32, 0.93, 1.26], this.heading)
    const from: Vec3 = [this.at[0] + x, y, this.at[1] + z]
    page.fillStyle = '#5cc4f5'
    for (let n = 0; n < 34; n++) {
      // a drop leaves every 50 ms and takes 400 ms to land
      const age = (t - 750 - n * 50) / 400
      if (age < 0 || age > 1) continue
      const spread = (((n * 7) % 5) - 2) * 0.035
      const drop: Vec3 = [
        mix(from[0], POT[0] + spread, age) - this.at[0],
        mix(from[1], POT[1], age * age),
        mix(from[2], POT[2] + 0.1, age) - this.at[1],
      ]
      const [px, py] = toPicture(drop, size, VIEW, ABOVE)
      page.globalAlpha = 1 - clamp((age - 0.8) / 0.2) * 0.7
      page.beginPath()
      page.ellipse(px, py, size * 0.0075, size * 0.012, 0, 0, Math.PI * 2)
      page.fill()
    }
    page.globalAlpha = 1
  }
}
