import type { Pip3dPose, Vec3 } from './pip3d'

// Pip as the guide in CY's World (Home, Part 112, in 3D since Part 124): how Pip stands, walks, waves and
// points at each moment. The room moves the drawing to the right place.

// The places Pip can stand: by the window (home) or beside one of the room's pins
export type Spot = 'home' | 'projects' | 'tracker' | 'about' | 'resume'

export type GuideMoment = {
  now: number // the clock, in milliseconds
  heading: number // which way Pip faces
  walking: boolean
  spot: Spot // where Pip is (or is going)
  greetAt: number // when Pip first waved hello; at home it waves again every 7 seconds
  hopAt: number // when someone tapped Pip (0 for never), for a happy little hop
  idle: boolean // nothing has happened for a while, so Pip looks around
  night: boolean
}

// How much the room's floor is squeezed by being seen from above: a step away from us looks this much
// shorter on the screen than a step sideways
const FLOOR = 0.55

// The way Pip faces to walk a step across the screen (dx, dy in pixels). Any direction: Pip has a back now.
export const headingFor = (dx: number, dy: number) => Math.atan2(dx, dy / FLOOR)

// Standing beside a pin, Pip turns towards it but keeps its face to the visitor
export const headingBeside = (side: 1 | -1) => side * 0.6

// Turns from one heading towards another the short way round, a little each frame
export function turnTowards(from: number, to: number, step: number) {
  const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return Math.abs(gap) <= step ? to : from + Math.sign(gap) * step
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const DOWN: Vec3 = [0.66, 0.43, 0.14] // a flipper at rest
const mirror = ([x, y, z]: Vec3): Vec3 => [-x, y, z]

// Where the flipper points: high for the monitors and the rack, lower for the shelves
const POINT: Record<Exclude<Spot, 'home'>, Vec3> = {
  projects: [0.92, 1.22, 0.2],
  tracker: [0.9, 1.26, 0.2],
  about: [0.98, 1.08, 0.2],
  resume: [0.98, 1.08, 0.2],
}

export function guidePose(m: GuideMoment): Pip3dPose {
  const { now } = m
  const pose: Pip3dPose = { heading: m.heading, backpack: true, night: m.night, closed: now % 3700 < 130 }

  if (m.walking) {
    // a waddle: rock from side to side, lift each foot in turn and swing the flippers
    const phase = (now / 1000) * 10
    const s = Math.sin(phase)
    const c = Math.cos(phase)
    pose.roll = s * 0.1
    pose.tilt = -s * 0.05
    pose.bob = Math.abs(s) * 0.035
    pose.leftFoot = [Math.max(0, -s) * 0.13, c * 0.1, Math.max(0, -s) * 0.3]
    pose.rightFoot = [Math.max(0, s) * 0.13, -c * 0.1, Math.max(0, s) * 0.3]
    pose.leftHand = [0.7, 0.52 + s * 0.06, 0.1 - c * 0.1]
    pose.rightHand = [-0.7, 0.52 - s * 0.06, 0.1 + c * 0.1]
  } else {
    pose.squash = 1 + Math.sin(now / 500) * 0.012 // breathing
    if (m.spot !== 'home') {
      // the flipper nearer the pin points at it
      const point = POINT[m.spot]
      if (m.heading >= 0) {
        pose.leftHand = point
        pose.leftOut = [0.6, -1, 0]
      } else {
        pose.rightHand = mirror(point)
        pose.rightOut = [-0.6, -1, 0]
      }
      if (m.spot === 'resume') {
        pose.prop = 'page' // holds the CV up
        pose.rightHand = [-0.56, 0.86, 0.46]
        pose.rightOut = [-1, -0.6, 0]
      }
      pose.happy = true
      pose.blush = 0.85
    } else {
      const w = (now - m.greetAt) % 7000
      if (w >= 0 && w < 1800) {
        const up = Math.sin((w / 1800) * Math.PI) ** 0.7
        pose.leftHand = mix3(DOWN, [0.84 + Math.sin(w / 90) * 0.08, 1.2, 0.16], up)
        pose.leftOut = [mix(1, 0.6, up), mix(0, -1, up), 0]
        pose.tilt = 0.07 * up
        pose.happy = up > 0.4
      }
      if (m.idle) pose.turn = Math.sin(now / 900) * 0.35
    }
  }

  if (m.hopAt) {
    const u = (now - m.hopAt) / 700
    if (u >= 0 && u < 1) {
      const up = Math.sin(u * Math.PI)
      pose.bob = up * 0.24
      pose.happy = true
      pose.blush = 0.95
      pose.prop = 'none'
      pose.leftHand = mix3(DOWN, [0.95, 1.05, 0.1], up)
      pose.rightHand = mirror(pose.leftHand)
      pose.leftOut = [0.6, -1, 0]
      pose.rightOut = [-0.6, -1, 0]
    }
  }
  return pose
}
