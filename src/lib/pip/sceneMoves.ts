import type { Pip3dPose } from './pip3d'
import { squatMove } from './squat'

// What Pip is doing on the painted pages of Parts 150 to 152: climbing the wall on Places, reading the list of jobs in
// Settings, and squatting a barbell beside the rack on Workouts. In the pool of an island (Part 173) Pip swims. since is
// the seconds since you last tapped Pip. The track, the court and the camp have a move of their own too (Part 174),
// and so do the two places where you choose what to log (Part 177): curling a dumbbell, and putting a shoe on.
// In the training yard (Part 178) Pip presses two dumbbells on the bench. On the park's scoreboard (Part 182) Pip rides
// a bike, warms up for a swim, or hops about for an activity of your own. On the save screen (Part 183) Pip shows you the
// stone, and jumps for joy once the session is saved. Beside the chest of your own activities (Part 184) Pip carries a tile.
export type SceneMove = 'climb' | 'list' | 'lift' | 'swim' | 'run' | 'play' | 'map' | 'balance' | 'box' | 'curl' | 'shoes' | 'press' | 'ride' | 'stroke' | 'hop' | 'show' | 'jump' | 'carry'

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

// On the spot, along the track
function run(clock: number, since: number): Pip3dPose {
  const beat = clock * 8.2
  const swing = Math.sin(beat)
  const hi = hello(since)
  const foot = (side: number): [number, number, number] => {
    const forward = Math.sin(beat) * side
    return [0.04 + 0.34 * Math.max(0, Math.cos(beat) * side), 0.3 * forward, -0.45 * forward]
  }
  return {
    heading: 0.72,
    view: 1.6,
    backpack: true,
    happy: true,
    lean: 0.16,
    bob: 0.03 + 0.07 * Math.abs(Math.cos(beat)),
    roll: 0.03 * swing,
    turn: mix(0, -0.45, hi),
    leftHand: [0.66, 0.9 - 0.15 * swing, 0.1 - 0.5 * swing],
    // a tap: this flipper waves on the run
    rightHand: [mix(-0.66, -1 - 0.16 * Math.sin(since * 11), hi), mix(0.9 + 0.15 * swing, 1.9, hi), mix(0.1 + 0.5 * swing, 0.1, hi)],
    leftFoot: foot(1),
    rightFoot: foot(-1),
  }
}

// Keeping the shuttlecock up with a racket
function play(clock: number, since: number): Pip3dPose {
  const beat = clock / 1.3
  const flight = beat - Math.floor(beat) // 0: it's hit
  const high = 4 * flight * (1 - flight)
  const hit = Math.max(0, Math.cos(flight * Math.PI * 2)) ** 3
  const hi = hello(since)
  return {
    heading: 0.22,
    view: 1.7,
    prop: 'racket',
    lit: high,
    happy: true,
    bob: 0.05 * hit,
    roll: 0.03 * Math.sin(clock * 2.4),
    turn: mix(-0.3, 0, hi),
    nod: mix(0.04 - 0.24 * high, 0, hi),
    rightHand: [-0.76, 0.98 + 0.2 * hit, 0.62],
    // a tap: the free flipper waves
    leftHand: [mix(0.95, 1.02 + 0.16 * Math.sin(since * 11), hi), mix(0.9 + 0.08 * high, 1.95, hi), 0.1],
    leftFoot: [0.05 * hit, 0, 0],
    rightFoot: [0.05 * hit, 0, 0],
  }
}

// Reading the map, and now and then looking up at where it leads
function map(clock: number, since: number): Pip3dPose {
  const turn = clock % 7
  const hi = hello(since)
  const up = Math.max(hi, ease(Math.max(0, Math.min(1, (turn - 4) * 2.5, (6.8 - turn) * 2.5))))
  return {
    heading: -0.12,
    view: 1.5,
    backpack: true,
    prop: 'map',
    happy: up > 0.5,
    closed: up < 0.5 && clock % 3.7 < 0.14,
    roll: 0.025 * Math.sin(clock * 1.5) + 0.06 * Math.sin(since * 9) * hi,
    nod: mix(0.13, -0.1, up),
    turn: mix(0.1 * Math.sin(clock * 1.2), mix(0.5, 0, hi), up),
    leftHand: [0.42, 0.86, 0.76],
    rightHand: [-0.42, 0.86, 0.76],
  }
}

// The tree: on one foot, hands together, then up and open like branches. Every other time on the other foot.
function balance(clock: number, since: number): Pip3dPose {
  const beat = clock / 9
  const at = beat - Math.floor(beat)
  const other = Math.floor(beat) % 2 === 1
  const hi = hello(since)
  const lifted = ease(Math.max(0, Math.min(1, at * 9, (1 - at) * 9)))
  const open = ease(Math.max(0, Math.min(1, (at - 0.28) * 5, (0.86 - at) * 7)))
  const sway = (0.035 * Math.sin(clock * 1.7) + 0.02 * Math.sin(clock * 2.9)) * lifted
  const up: [number, number, number] = [0.34 * lifted, 0.12 * lifted, 0]
  const hand = (side: number): [number, number, number] => [side * mix(0.13, 0.9, open), mix(0.98, 1.48, open), mix(0.62, 0.05, open)]
  const right = hand(-1)
  return {
    heading: 0.08,
    view: 1.6,
    closed: hi < 0.3,
    happy: hi >= 0.3,
    roll: sway + (other ? -0.04 : 0.04) * lifted,
    tilt: -sway,
    leftHand: hand(1),
    // a tap: a little wave, still on one foot
    rightHand: [mix(right[0], -1.02 - 0.16 * Math.sin(since * 11), hi), mix(right[1], 1.95, hi), mix(right[2], 0.1, hi)],
    leftFoot: other ? up : undefined,
    rightFoot: other ? undefined : up,
  }
}

// Two quick punches, a breath behind the gloves, and again
function box(clock: number, since: number): Pip3dPose {
  const at = (clock / 1.9) % 1
  const punch = (start: number) => Math.max(0, Math.sin(Math.min(1, Math.max(0, (at - start) * 4.4)) * Math.PI)) ** 1.5
  const one = punch(0.08)
  const two = punch(0.32)
  const hop = Math.abs(Math.sin(clock * 5))
  const hi = hello(since)
  return {
    at: [0.1 * (one + two), 0, 0],
    heading: 0.7 - 0.45 * one + 0.4 * two, // the body turns into each punch
    view: 1.6,
    prop: 'gloves',
    happy: true,
    bob: 0.04 * hop,
    lean: 0.02 + 0.15 * (one + two),
    roll: 0.03 * Math.sin(clock * 5),
    turn: mix(-0.25, -0.5, hi),
    leftHand: [mix(0.6, 0.3, one), mix(1, 1.16, one), mix(0.34, 1.05, one)],
    // a tap: this glove goes up, like a winner
    rightHand: [mix(mix(-0.6, -0.3, two), -0.9 - 0.08 * Math.sin(since * 11), hi), mix(mix(1, 1.16, two), 1.85, hi), mix(mix(0.34, 1.05, two), 0.15, hi)],
    leftFoot: [0.04 * hop, 0.1, 0],
    rightFoot: [0.04 * hop, -0.1, 0],
  }
}

// A dumbbell, slowly up and down
function curl(clock: number, since: number): Pip3dPose {
  const up = ease(0.5 - 0.5 * Math.cos(clock * 2.4))
  const hi = hello(since)
  return {
    heading: 0.1,
    view: 1.45,
    prop: 'dumbbell',
    happy: hi > 0.3 || up > 0.6,
    closed: clock % 4.3 < 0.15,
    squash: 1 + up * 0.015,
    tilt: 0.06,
    nod: -0.08,
    turn: mix(-0.2 + 0.1 * Math.sin(clock * 0.7), 0.1, hi),
    leftHand: [mix(0.68, 0.88, up), mix(0.8, 1.14, up), mix(0.42, 0.24, up)],
    leftOut: [1, -0.6, -0.2],
    // a tap: the free flipper waves
    rightHand: [mix(-0.62, -1.02 - 0.16 * Math.sin(since * 11), hi), mix(0.62, 1.95, hi), mix(0.3, 0.1, hi)],
  }
}

// Sitting on the bench, one foot up, pulling the laces tight: a tug, a look, and another tug
function shoes(clock: number, since: number): Pip3dPose {
  const at = (clock / 1.7) % 1
  const tug = Math.max(0, Math.sin(at * Math.PI * 2)) ** 2
  const hi = hello(since)
  return {
    heading: 0.35,
    view: 1.45,
    above: 0.12,
    floating: true,
    prop: 'shoe',
    happy: hi > 0.3,
    closed: hi < 0.3 && clock % 3.9 < 0.14,
    squash: 0.9,
    lean: mix(0.16, 0.02, hi),
    nod: mix(0.2 + 0.03 * tug, -0.06, hi),
    turn: mix(0.12, 0, hi),
    roll: 0.02 * Math.sin(clock * 1.5),
    leftFoot: [0.3, 0.5, -0.55],
    rightFoot: [0.05, 0.42, -0.1],
    leftHand: [0.5, mix(0.55, 0.68, tug), 0.72],
    // a tap: this flipper lets go and waves
    rightHand: [mix(-0.02 - 0.1 * tug, -1.02 - 0.16 * Math.sin(since * 11), hi), mix(mix(0.55, 0.7, tug), 1.85, hi), mix(0.8, 0.1, hi)],
  }
}

// Lying back on the yard's bench (a picture of its own), two dumbbells up and slowly down again
function press(clock: number, since: number): Pip3dPose {
  const at = (clock / 2.6) % 1
  const up = ease(Math.min(1, Math.min(at, 1 - at) * 2.6))
  const roll = 0.05 * Math.sin(since * 9) * hello(since) // both flippers are full, so a tap gets a happy wiggle
  const hand = mix(0.96, 0.84, up)
  const high = mix(0.8, 1.36, up)
  const out = mix(0.36, 0.3, up)
  return {
    heading: -0.68,
    above: 0.12,
    view: 1.5,
    floating: true,
    prop: 'dumbbells',
    lean: -0.72,
    bob: 0.12,
    roll,
    nod: 0.15 - 0.04 * up,
    turn: 0.32,
    closed: at > 0.1 && at < 0.38 && roll === 0, // pushing
    happy: true,
    blush: mix(0.6, 1, up),
    leftHand: [hand, high, out],
    rightHand: [-hand, high, out],
    leftOut: [1, -0.6, 0],
    rightOut: [-1, -0.6, 0],
    leftFoot: [0.24, 0.5, -0.5],
    rightFoot: [0.24 + 0.03 * up, 0.5, -0.5],
  }
}

// On the bike, which is a picture of its own behind Pip: both flippers hold the bars while the feet go round
function ride(clock: number, since: number): Pip3dPose {
  const beat = clock * 5.2
  const hi = hello(since)
  const foot = (turned: number): [number, number, number] => [
    0.02 + 0.13 * Math.sin(beat + turned),
    0.02 + 0.15 * Math.cos(beat + turned),
    -0.18 * Math.sin(beat + turned),
  ]
  return {
    heading: -1.12,
    view: 1.6,
    above: 0.06,
    backpack: true,
    floating: true,
    happy: true,
    lean: 0.12,
    bob: 0.012 * Math.sin(beat * 2),
    roll: 0.025 * Math.sin(beat),
    turn: mix(0.35 + 0.1 * Math.sin(clock * 0.8), 0.75, hi),
    leftHand: [0.44, 1.26, 0.8],
    // a tap: this flipper lets go and waves
    rightHand: [mix(-0.3, -1.02 - 0.16 * Math.sin(since * 11), hi), mix(1.22, 1.95, hi), mix(0.8, 0.1, hi)],
    leftFoot: foot(0),
    rightFoot: foot(Math.PI),
  }
}

// Front crawl on dry land: one flipper after the other goes up, forwards and round again
function stroke(clock: number, since: number): Pip3dPose {
  const beat = clock * 2.7
  const hi = hello(since)
  const hand = (side: number, at: number): [number, number, number] => [
    side * (0.72 + 0.14 * Math.sin(at)),
    0.95 + 0.62 * Math.sin(at),
    0.12 + 0.5 * Math.cos(at),
  ]
  const right = hand(-1, beat + Math.PI)
  return {
    heading: 0.3 * Math.sin(clock * 0.45),
    view: 1.6,
    happy: true,
    lean: 0.08,
    roll: 0.07 * Math.sin(beat),
    turn: 0.22 * Math.sin(beat + 0.6) * (1 - hi),
    nod: -0.04,
    leftHand: hand(1, beat),
    rightHand: [mix(right[0], -1.02 - 0.16 * Math.sin(since * 11), hi), mix(right[1], 1.95, hi), mix(right[2], 0.1, hi)],
    leftFoot: [0.05 * Math.max(0, Math.sin(beat)), 0, 0],
    rightFoot: [0.05 * Math.max(0, -Math.sin(beat)), 0, 0],
  }
}

// From one foot to the other, flippers up: ready for anything
function hop(clock: number, since: number): Pip3dPose {
  const beat = clock * 4.4
  const side = Math.sin(beat)
  const up = Math.abs(side)
  const hi = hello(since)
  return {
    heading: 0.1 * side,
    view: 1.6,
    happy: true,
    bob: 0.09 * up + 0.08 * hi * Math.abs(Math.sin(since * 9)),
    squash: 1 - 0.035 * (1 - up),
    roll: 0.1 * side,
    tilt: -0.06 * side,
    leftHand: [0.94, 1.3 + 0.38 * Math.max(0, side) + 0.3 * hi, 0.2],
    rightHand: [-0.94, 1.3 + 0.38 * Math.max(0, -side) + 0.3 * hi, 0.2],
    leftFoot: [0.16 * Math.max(0, side), 0.06, -0.25 * Math.max(0, side)],
    rightFoot: [0.16 * Math.max(0, -side), 0.06, -0.25 * Math.max(0, -side)],
  }
}

// One flipper to the glowing stone beside Pip: look at that!
function show(clock: number, since: number): Pip3dPose {
  const hi = hello(since)
  const sway = Math.sin(clock * 1.5)
  return {
    heading: 0.34,
    view: 1.45,
    happy: true,
    closed: false,
    bob: 0.03 * Math.abs(Math.sin(clock * 2.2)) + 0.16 * Math.abs(Math.sin(since * 7)) * hi,
    roll: 0.03 * sway,
    turn: mix(0.16 + 0.1 * Math.sin(clock * 0.8), -0.3, hi),
    nod: -0.06,
    leftHand: [1.02, 1.42 + 0.05 * sway, 0.34],
    // a tap: the other flipper waves
    rightHand: [mix(-0.56, -1.02 - 0.16 * Math.sin(since * 11), hi), mix(0.84, 1.95, hi), mix(0.5, 0.1, hi)],
  }
}

// Up in the air with both flippers out, down with a little squash, and again. A tap makes Pip jump higher.
function jump(clock: number, since: number): Pip3dPose {
  const at = (clock / 1.15) % 1
  const up = at < 0.72 ? 4 * (at / 0.72) * (1 - at / 0.72) : 0
  const land = at < 0.72 ? 0 : Math.sin(((at - 0.72) / 0.28) * Math.PI)
  const high = up * (0.42 + 0.14 * hello(since))
  const out = mix(1.02, 1.12, up)
  const flap = 0.07 * Math.sin(clock * 15) * up
  return {
    heading: 0.2,
    view: 1.75,
    happy: true,
    bob: high,
    squash: 1 - 0.07 * land,
    roll: 0.07 * Math.sin(Math.floor(clock / 1.15) * 2.4) * up,
    nod: -0.12 * up,
    leftHand: [out, mix(1.5, 1.95, up) + flap, 0.12],
    rightHand: [-out, mix(1.5, 1.95, up) + flap, 0.12],
    leftFoot: [high + 0.05 * up, 0.16 * up, -0.35 * up],
    rightFoot: [high, 0.1 * up, -0.2 * up],
  }
}

// Holding up a tile from the chest, which is a picture of its own in front of Pip (ChestPip). The flippers stay where the
// tile is, so only the rest of Pip moves.
function carry(clock: number, since: number): Pip3dPose {
  const hi = hello(since)
  return {
    heading: 0.42,
    view: 1.45,
    happy: true,
    squash: 1 - 0.012 * (1 + Math.sin(clock * 2)),
    roll: 0.018 * Math.sin(clock * 1.3),
    tilt: 0.05 * Math.sin(clock * 1.3 + 0.6) + 0.1 * Math.sin(since * 7) * hi,
    turn: mix(0.1 * Math.sin(clock * 0.8), -0.4, hi),
    nod: mix(0.06, -0.06, hi),
    leftHand: [0.5, 0.94, 0.78],
    // a tap: this flipper lets go and waves
    rightHand: [mix(-0.4, -1.02 - 0.16 * Math.sin(since * 11), hi), mix(0.9, 1.95, hi), mix(0.8, 0.1, hi)],
  }
}

export const sceneMoves: Record<SceneMove, { still: string; pose: (clock: number, since: number) => Pip3dPose }> = {
  climb: { still: '/images/pip/climb.webp', pose: climb },
  list: { still: '/images/pip/list.webp', pose: list },
  lift: { still: '/images/pip/lift.webp', pose: lift },
  swim: { still: '/images/pip/swim.webp', pose: swim },
  run: { still: '/images/pip/run.webp', pose: run },
  play: { still: '/images/pip/play.webp', pose: play },
  map: { still: '/images/pip/map.webp', pose: map },
  balance: { still: '/images/pip/balance.webp', pose: balance },
  box: { still: '/images/pip/box.webp', pose: box },
  curl: { still: '/images/pip/curl.webp', pose: curl },
  shoes: { still: '/images/pip/shoes.webp', pose: shoes },
  press: { still: '/images/pip/press.webp', pose: press },
  ride: { still: '/images/pip/ride.webp', pose: ride },
  stroke: { still: '/images/pip/stroke.webp', pose: stroke },
  hop: { still: '/images/pip/hop.webp', pose: hop },
  show: { still: '/images/pip/show.webp', pose: show },
  jump: { still: '/images/pip/jump.webp', pose: jump },
  carry: { still: '/images/pip/carry.webp', pose: carry },
}
