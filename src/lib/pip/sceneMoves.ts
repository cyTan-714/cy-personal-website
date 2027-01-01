import type { Pip3dPose } from './pip3d'
import { squatMove } from './squat'

// What Pip is doing on the painted pages of Parts 150 to 152: climbing the wall on Places, reading the list of jobs in
// Settings, and squatting a barbell beside the rack on Workouts. In the pool of an island (Part 173) Pip swims. since is
// the seconds since you last tapped Pip.
export type SceneMove = 'climb' | 'list' | 'lift' | 'swim'

const HELLO = 2.4 // seconds a tap's hello takes

const ease = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// 0, up to 1 and back to 0, over the hello
const hello = (since: number) => (since < 0 || since > HELLO ? 0 : ease(Math.min(1, since * 3, (HELLO - since) * 3)))

function climb(clock: number, since: number): Pip3dPose {
  // one hand up, then the other, with a rest in between
  const beat = clock / 2.6
  const step = Math.floor(beat)
  const moved = ease(Math.min(1, (beat - step) * 2.2))
  const side = step % 2 ? 1 - moved : moved // 0: the left hand is up, 1: the right one
  const push = Math.sin(moved * Math.PI)
  const hi = hello(since)
  return {
    heading: 3.5,
    above: 0.02,
    backpack: true,
    floating: true,
    night: false, // the lamps light the wall, so there's no moonlight around Pip
    happy: true,
    view: 1.6,
    bob: 0.05 * push,
    roll: mix(-0.05, 0.05, side) + 0.05 * Math.sin(since * 9) * hi,
    leftHand: [1, mix(2.15, 1.75, side), 0.35],
    // a tap: this hand lets go and waves
    rightHand: [mix(-1, -1.02 - 0.16 * Math.sin(since * 11), hi), mix(mix(1.75, 2.15, side), 1.95, hi), mix(0.35, -0.2, hi)],
    leftFoot: [mix(0.22, 0.04, side), 0.1, 0],
    rightFoot: [mix(0.02, 0.2, side), 0.1, 0],
    turn: mix(-0.75, -1.05, hi),
  }
}

function list(clock: number, since: number): Pip3dPose {
  const hi = hello(since)
  return {
    heading: -0.25,
    view: 1.4,
    backpack: true,
    prop: 'page',
    happy: hi > 0.3,
    closed: clock % 4.1 < 0.15,
    roll: 0.025 * Math.sin(clock * 1.6),
    nod: mix(0.1 + 0.04 * Math.sin(clock * 1.1), -0.06, hi),
    turn: mix(-0.3 + 0.12 * Math.sin(clock * 0.9), 0.2, hi),
    leftHand: [mix(0.5, 0.95 + 0.14 * Math.sin(since * 11), hi), mix(1, 1.75, hi), mix(0.85, 0.3, hi)],
    rightHand: [-0.5, 1, 0.85],
  }
}

function lift(clock: number, since: number): Pip3dPose {
  // both hands are full, so a tap gets a happy wiggle
  const roll = 0.08 * Math.sin(since * 9) * hello(since)
  return { ...squatMove.pose(clock * 1000), roll, heading: 0.12, view: 1.6, happy: true, closed: false, mat: 'none' }
}

// On the spot, facing us: both flippers reach forward, then sweep out to the sides. The page hides what's under water.
function swim(clock: number, since: number): Pip3dPose {
  const beat = clock * 2.1
  const out = 0.5 - 0.5 * Math.cos(beat)
  const hi = hello(since)
  const reach = mix(0.35, 1.15, out)
  const height = mix(1.3, 1.18, out)
  return {
    heading: 0.16 * Math.sin(clock * 0.5),
    view: 1.6,
    above: 0.1,
    floating: true,
    happy: true,
    lean: 0.16,
    bob: 0.07 * Math.sin(beat + 0.8),
    roll: 0.04 * Math.sin(clock * 1.05),
    nod: -0.08,
    leftHand: [reach, height, mix(1, 0.2, out)],
    // a tap: this flipper comes out of the water and waves
    rightHand: [mix(-reach, -1.02 - 0.16 * Math.sin(since * 11), hi), mix(height, 1.95, hi), mix(mix(1, 0.2, out), 0.1, hi)],
  }
}

export const sceneMoves: Record<SceneMove, { still: string; pose: (clock: number, since: number) => Pip3dPose }> = {
  climb: { still: '/images/pip/climb.webp', pose: climb },
  list: { still: '/images/pip/list.webp', pose: list },
  lift: { still: '/images/pip/lift.webp', pose: lift },
  swim: { still: '/images/pip/swim.webp', pose: swim },
}
