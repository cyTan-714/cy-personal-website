import type { Pip3dPose, Vec3 } from './pip3d'

// Pip on the Training Island (Part 135): how Pip stands, walks, jogs, lifts, waves and cheers. Where Pip is comes
// from lib/island/walk. The island is seen from higher up than CY's World's room, and so is Pip.

export type IslanderDoing = 'stand' | 'walk' | 'jog' | 'lift' | 'wave' | 'cheer'

export type IslanderMoment = {
  clock: number // seconds
  since: number // seconds since Pip started doing this
  doing: IslanderDoing
  heading: number
  night: boolean
}

const ABOVE = 0.6 // how far above Pip we look from, in radians, like the painting

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const ease = (t: number) => t * t * (3 - 2 * t)

export function islanderPose({ clock, since, doing, heading, night }: IslanderMoment): Pip3dPose {
  const pose: Pip3dPose = { heading, night, above: ABOVE, backpack: true, closed: clock % 3.7 < 0.16 }

  if (doing === 'walk' || doing === 'jog') {
    // a waddle: rock from side to side, lift each foot in turn and swing the flippers
    const jog = doing === 'jog'
    const phase = clock * (jog ? 12 : 9.6)
    const s = Math.sin(phase)
    const c = Math.cos(phase)
    const high = jog ? 0.2 : 0.13 // how high the feet come up
    const far = jog ? 0.15 : 0.1 // how far they and the flippers swing
    pose.roll = s * (jog ? 0.07 : 0.1)
    pose.tilt = -s * 0.05
    pose.bob = Math.abs(s) * (jog ? 0.09 : 0.035)
    pose.leftFoot = [Math.max(0, -s) * high, c * far, Math.max(0, -s) * 0.3]
    pose.rightFoot = [Math.max(0, s) * high, -c * far, Math.max(0, s) * 0.3]
    if (jog) {
      // leaning in, flippers bent and pumping
      pose.lean = 0.12
      pose.blush = 0.85
      pose.leftHand = [0.56, 0.76 - c * 0.1, 0.3 - c * 0.2]
      pose.rightHand = [-0.56, 0.76 + c * 0.1, 0.3 + c * 0.2]
      pose.leftOut = [1, -0.4, -0.6]
      pose.rightOut = [-1, -0.4, -0.6]
    } else {
      pose.leftHand = [0.7, 0.52 + s * 0.06, 0.1 - c * 0.1]
      pose.rightHand = [-0.7, 0.52 - s * 0.06, 0.1 + c * 0.1]
    }
    return pose
  }

  if (doing === 'lift') {
    // a dumbbell curl, about one every 2.6 seconds; the backpack comes off for it
    const up = ease(0.5 - 0.5 * Math.cos(since * 2.4))
    pose.backpack = false
    pose.prop = 'dumbbell'
    pose.tilt = 0.06
    pose.nod = -0.1
    pose.turn = -0.2
    pose.squash = 1 + up * 0.015
    pose.leftHand = mix3([0.68, 0.8, 0.42], [0.88, 1.14, 0.24], up)
    pose.leftOut = [1, -0.6, -0.2]
    pose.rightHand = [-0.27, 0.68, 0.48]
    pose.rightOut = [-1, -0.35, 0]
    return pose
  }

  if (doing === 'wave' || doing === 'cheer') {
    pose.happy = true
    pose.blush = 0.85
    pose.tilt = 0.07
    pose.roll = 0.02
    pose.squash = 1 + Math.sin(since * 2) * 0.01
    pose.leftHand = [0.84 + Math.sin(since * 9) * 0.07, 1.2, 0.16]
    pose.leftOut = [0.6, -1, 0]
    if (doing === 'cheer') {
      // both flippers up, and hopping
      pose.tilt = 0
      pose.bob = Math.abs(Math.sin(since * 7)) * 0.26
      pose.rightHand = [-0.84 - Math.sin(since * 9) * 0.07, 1.2, 0.16]
      pose.rightOut = [-0.6, -1, 0]
    }
    return pose
  }

  // standing: breathing, and looking around a little
  const breath = Math.sin(clock * 2)
  pose.squash = 1 + breath * 0.012
  pose.tilt = Math.sin(clock * 0.7) * 0.03
  pose.leftHand = [0.66, 0.43 + breath * 0.01, 0.14]
  pose.rightHand = [-0.66, 0.43 + breath * 0.01, 0.14]
  return pose
}
