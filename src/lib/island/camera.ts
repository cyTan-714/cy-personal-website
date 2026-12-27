import type { IslandPlace } from '../tracker'
import { PLACE_ON_MAP, STANDS, type Box, type Point } from './map'

// What the island's window shows (Part 135): the point of the painting in the middle of it, and how much
// bigger or smaller than the painting everything is drawn
export type Camera = { x: number; y: number; scale: number }
export type Window = { width: number; height: number }

// The whole island, without the space around it, and the room its buttons need
const WHOLE = { width: 1290, height: 1041, middle: [711, 540] as Point }

export function lookAt(place: IslandPlace | null, { width, height }: Window): Camera {
  if (place === null) {
    const scale = Math.min((width - 12) / WHOLE.width, (height - 130) / WHOLE.height)
    return { x: WHOLE.middle[0], y: WHOLE.middle[1] - 22 / scale, scale }
  }
  const { at, width: across } = PLACE_ON_MAP[place].see
  const scale = width / across
  return { x: at[0], y: at[1] + 4 / scale, scale }
}

// A hidden place that was found can lie outside the close-up it belongs to: then both Pip and that place, with
// some room around them
export function lookAtFound(place: IslandPlace, [x, y, across, down]: Box, { width, height }: Window): Camera {
  const { see, stand } = PLACE_ON_MAP[place]
  const [pipX, pipY] = STANDS[stand]
  const left = Math.min(x, pipX - 45)
  const right = Math.max(x + across, pipX + 45)
  const top = Math.min(y, pipY - 120) // room for Pip's words
  const bottom = Math.max(y + down, pipY + 15)
  const scale = Math.min(width / Math.max(see.width, right - left + 60), (height - 130) / (bottom - top))
  return { x: (left + right) / 2, y: (top + bottom) / 2 + 4 / scale, scale }
}

// Glides the camera to where it should be, quickly at first. True while it's still moving.
export function glide(camera: Camera, goal: Camera, seconds: number, jump: boolean) {
  const part = jump ? 1 : 1 - Math.exp(-seconds * 5.5)
  const still = Math.abs(goal.x - camera.x) < 0.05 && Math.abs(goal.y - camera.y) < 0.05 && Math.abs(goal.scale - camera.scale) < 0.0002
  if (still) return false
  camera.x += (goal.x - camera.x) * part
  camera.y += (goal.y - camera.y) * part
  camera.scale += (goal.scale - camera.scale) * part
  return true
}

export const toWindow = ([x, y]: Point, camera: Camera, size: Window): Point => [
  (x - camera.x) * camera.scale + size.width / 2,
  (y - camera.y) * camera.scale + size.height / 2,
]

export const toPainting = ([x, y]: Point, camera: Camera, size: Window): Point => [
  (x - size.width / 2) / camera.scale + camera.x,
  (y - size.height / 2) / camera.scale + camera.y,
]
