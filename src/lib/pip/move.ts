import type { Pip3dPose, Vec3 } from './pip3d'

// What a loading screen's Pip does (squat.ts, phone.ts, scale.ts), for PipLoader to play
export type PipMove = {
  pose: (ms: number) => Pip3dPose // Pip at a moment, in milliseconds since the screen opened
  // Small flat things drawn on top of Pip, such as a drop of sweat. size is the picture's size in pixels.
  extras?: (page: CanvasRenderingContext2D, ms: number, dark: boolean, size: number) => void
  still: string // the picture shown until the 3D is ready, and on browsers that can't draw it
  stillAt: number // the moment in that picture, also shown to members who asked for less motion
}

export const clamp = (t: number) => Math.min(1, Math.max(0, t))
export const ease = (t: number) => {
  const k = clamp(t)
  return k * k * (3 - 2 * k)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const mirror = ([x, y, z]: Vec3): Vec3 => [-x, y, z]
// A quick blink every so often
export const blinking = (ms: number, every: number) => ms % every > every - 130

// A point beside Pip, when Pip faces another way
export const turned = ([x, y, z]: Vec3, heading: number): Vec3 => [
  x * Math.cos(heading) + z * Math.sin(heading),
  y,
  z * Math.cos(heading) - x * Math.sin(heading),
]
