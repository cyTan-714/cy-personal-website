import type { IslandPlace } from '../tracker'
import { PLACE_ON_MAP, STANDS, type Box, type Point } from './map'

// What the island's window shows (Part 135): the point of the painting in the middle of it, and how much
// bigger or smaller than the painting everything is drawn
export type Camera = { x: number; y: number; scale: number }
export type Window = { width: number; height: number; room: Room }
// What the greeting, the buttons and the signs over the island take from its window, on each side in px. It's the
// window's own padding (island-view in index.css), so each screen size sets it there.
export type Room = { top: number; right: number; bottom: number; left: number }

// The whole island, without the space around it
const WHOLE = { width: 1290, height: 1041, middle: [711, 540] as Point }
const PHONE = 640 // px; narrower than this, a close-up fills the width, however low the window is
const CLOSEST = 1.9 // closer than this, the painting looks soft

export function readRoom(view: Element): Room {
  const style = getComputedStyle(view)
  return { top: parseFloat(style.paddingTop), right: parseFloat(style.paddingRight), bottom: parseFloat(style.paddingBottom), left: parseFloat(style.paddingLeft) }
}

const freeIn = ({ width, height, room }: Window) => ({ across: width - room.left - room.right, down: height - room.top - room.bottom })

// Puts a point of the painting in the middle of the free part of the window
function centred([x, y]: Point, scale: number, { room }: Window): Camera {
  return { x: x - (room.left - room.right) / 2 / scale, y: y - (room.top - room.bottom) / 2 / scale, scale }
}

export function lookAt(place: IslandPlace | null, size: Window): Camera {
  const free = freeIn(size)
  if (place === null) return centred(WHOLE.middle, Math.min(free.across / WHOLE.width, free.down / WHOLE.height), size)
  const { at, width } = PLACE_ON_MAP[place].see
  const scale = free.across / width
  return centred(at, size.width < PHONE ? scale : Math.min(scale, free.down / (width * 0.8), CLOSEST), size)
}

// A hidden place that was found can lie outside the close-up it belongs to: then both Pip and that place, with
// some room around them
export function lookAtFound(place: IslandPlace, [x, y, across, down]: Box, size: Window): Camera {
  const { see, stand } = PLACE_ON_MAP[place]
  const [pipX, pipY] = STANDS[stand]
  const left = Math.min(x, pipX - 45)
  const right = Math.max(x + across, pipX + 45)
  const top = Math.min(y, pipY - 120) // room for Pip's words
  const bottom = Math.max(y + down, pipY + 15)
  const free = freeIn(size)
  // 122: the greeting and the arrows lie over the window's top and bottom
  const scale = Math.min(lookAt(place, size).scale, free.across / Math.max(see.width, right - left + 60), (free.down - 122) / (bottom - top))
  return centred([(left + right) / 2, (top + bottom) / 2], scale, size)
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
