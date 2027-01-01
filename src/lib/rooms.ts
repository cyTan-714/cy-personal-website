import type { Point } from './island/map'
import { ISLE, PLOTS, type Piece, type PlotName } from './community'

// The inside of a place on a member's small island (Parts 168 and 169; IslandRoomEndpoints.cs in the API). Only the gym has
// one for now.

export type RoomWall = 'cocoa' | 'peach' | 'butter' | 'sage' | 'sky' | 'lilac'
export type RoomThing = 'plant' | 'punchBag' | 'radio' | 'dumbbells' | 'kettlebells' | 'lamp' | 'trophy' | 'bench' | 'bell'
export type RoomSpot = 'left' | 'front' | 'right'

// What its member chose for it. null is an empty spot.
export type RoomLayout = { wall: RoomWall } & Record<RoomSpot, RoomThing | null>
export type VisitedRoom = { place: Piece; room: RoomLayout }

// The places this version of the site can show the inside of
export const hasInside = (place: Piece) => place === 'gym'

// ----- The room's picture -----
//
// Everything is in the pixels of room-gym.webp: the house with its front open, on its own bit of the island.

const ROOM = { width: 1628, height: 928 }

const percent = (x: number, y: number, width: number) => ({
  left: `${(x / ROOM.width) * 100}%`,
  top: `${(y / ROOM.height) * 100}%`,
  width: `${(width / ROOM.width) * 100}%`,
})

// The colours the wall can have are pictures of it, laid over the room's own cocoa
export const wallPicture = (wall: RoomWall) => (['peach', 'butter', 'sage', 'sky', 'lilac'].includes(wall) ? `room-wall-${wall}` : null)
export const WALL = percent(480, 106, 770)

// Each spot: where its feet stand, and how near it is
const SPOTS: Record<RoomSpot, { feet: Point; near: number }> = {
  left: { feet: [392, 568], near: 0.95 },
  right: { feet: [1385, 582], near: 0.95 },
  front: { feet: [1020, 672], near: 1.06 },
}
export const SPOT_NAMES = Object.keys(SPOTS) as RoomSpot[] // the front one last, so it's painted over the others

// How wide each thing is in the room, and its picture's own size
const THINGS: Record<RoomThing, { width: number; size: [width: number, height: number] }> = {
  plant: { width: 112, size: [199, 356] },
  punchBag: { width: 158, size: [288, 385] },
  radio: { width: 182, size: [338, 266] },
  dumbbells: { width: 165, size: [341, 290] },
  kettlebells: { width: 145, size: [280, 240] },
  lamp: { width: 92, size: [168, 309] },
  trophy: { width: 158, size: [325, 336] },
  bench: { width: 178, size: [353, 317] },
  bell: { width: 150, size: [346, 369] },
}

// Where a thing goes in its spot, or null for an empty one (or a thing this version of the site doesn't know yet)
export function thingStyle(spot: RoomSpot, thing: RoomThing | null) {
  if (!thing || !(thing in THINGS)) return null
  const { feet, near } = SPOTS[spot]
  const { width, size } = THINGS[thing]
  const wide = width * near
  return percent(feet[0] - wide / 2, feet[1] - (wide * size[1]) / size[0], wide)
}

// Weight plates on the wall, one for each older session
const PLATES = ['red', 'yellow', 'blue']
export const PLATES_SHOWN = PLATES.length
export const plateAt = (index: number) => ({ picture: `room-plate-${PLATES[index]}`, style: percent(972, 184 + index * 92, 252) })

// What a room needs before its door opens
export const roomPictures = ({ place, room }: VisitedRoom) => [`room-${place}`, wallPicture(room.wall)].filter((name) => name !== null)

// The middle of a plot: where the island comes closer when you go in
export function plotMiddle(plot: PlotName) {
  const { at, width } = PLOTS[plot]
  return `${(at[0] / ISLE.width) * 100}% ${((at[1] - width * 0.35) / ISLE.height) * 100}%`
}
