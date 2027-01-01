import i18n from '../i18n'
import { apiFetch } from './api'
import type { Point } from './island/map'
import { ISLE, PLOTS, type Kind, type Piece, type PlotName } from './community'
import type { SceneMove } from './pip/sceneMoves'
import { kindName } from './tracker'

// The inside of a place on a member's small island (Parts 168 to 175; IslandRoomEndpoints.cs in the API).

export type RoomWall = 'cocoa' | 'peach' | 'butter' | 'sage' | 'sky' | 'lilac'
export type RoomThing =
  | 'plant'
  | 'punchBag'
  | 'radio'
  | 'dumbbells'
  | 'kettlebells'
  | 'lamp'
  | 'trophy'
  | 'bench'
  | 'bell'
  | 'crashPad'
  | 'chalkBucket'
  | 'shoeRack'
  | 'ropeStand'
  | 'sunLounger'
  | 'parasol'
  | 'swimBoards'
  | 'beachBall'
  | 'hurdle'
  | 'waterTable'
  | 'runningShoes'
  | 'cones'
  | 'racketStand'
  | 'shuttlecocks'
  | 'umpireChair'
  | 'courtBench'
  | 'campfire'
  | 'backpack'
  | 'campChair'
  | 'campStove'
  | 'yogaMats'
  | 'stoneStack'
  | 'singingBowl'
  | 'fountain'
  | 'gloveStand'
  | 'cornerStool'
  | 'kickPads'
  | 'gong'
export type RoomSpot = 'left' | 'front' | 'right'

// What its member chose for it. null is an empty spot.
export type RoomLayout = { wall: RoomWall } & Record<RoomSpot, RoomThing | null>
export type VisitedRoom = { place: InsidePlace; room: RoomLayout }

// ----- Changing your own -----

// changed: whether you ever saved one. standard: how it looks until you do.
export type MyRoom = { place: InsidePlace; room: RoomLayout; changed: boolean; standard: RoomLayout }

const address = (place: InsidePlace) => `/api/community/rooms/${place}`
export const getMyRoom = (place: InsidePlace) => apiFetch<MyRoom>(address(place))
export const saveMyRoom = (place: InsidePlace, room: RoomLayout) => apiFetch<MyRoom>(address(place), { method: 'PUT', body: room })
export const clearMyRoom = (place: InsidePlace) => apiFetch<MyRoom>(address(place), { method: 'DELETE' })

// What you've changed and not saved yet. asStandard: saving it forgets your own room, so it's the standard one again.
export type RoomDraft = { room: RoomLayout; asStandard: boolean }

export const sameRoom = (a: RoomLayout, b: RoomLayout) => a.wall === b.wall && SPOT_NAMES.every((spot) => a[spot] === b[spot])

// Kept until the page is loaded again, so a look outside doesn't lose it. With whose it is, as another member may sign in.
let kept: { handle: string; place: InsidePlace; draft: RoomDraft } | null = null

export const readRoomDraft = (handle: string, place: InsidePlace) => (kept?.handle === handle && kept.place === place ? kept.draft : null)

export function keepRoomDraft(handle: string, place: InsidePlace, draft: RoomDraft | null) {
  kept = draft && { handle, place, draft }
}

// ----- The room's picture -----
//
// Everything is in the pixels of room-gym.webp: the house with its front open, on its own bit of the island. The other
// places are drawn over the same plan, so their sign and their board are where the gym's are.

const ROOM = { width: 1628, height: 928 }

const percent = (x: number, y: number, width: number) => ({
  left: `${(x / ROOM.width) * 100}%`,
  top: `${(y / ROOM.height) * 100}%`,
  width: `${(width / ROOM.width) * 100}%`,
})

// Where a thing can stand: where its feet are, and how near it is
type Spots = Record<RoomSpot, { feet: Point; near: number }>

type Inside = {
  kind: Kind // what's done here
  spots: Spots
  things: RoomThing[] // what can stand here
  wall: ReturnType<typeof percent> // where the pictures of its wall go
  easel: ReturnType<typeof percent>
  pip: { move: SceneMove; style: ReturnType<typeof percent> }
  middle: number // what phones see first is around here, as a part of the width
  over?: number // how far its roof goes over the top of the others' pictures
}

const ANYWHERE: RoomThing[] = ['plant', 'radio', 'lamp', 'trophy', 'bell']
const GYM_SPOTS: Spots = {
  left: { feet: [392, 568], near: 0.95 },
  right: { feet: [1385, 582], near: 0.95 },
  front: { feet: [1020, 672], near: 1.06 },
}

// The places this version of the site can show the inside of
const INSIDES = {
  gym: {
    kind: { type: 'gym', sport: null },
    spots: GYM_SPOTS,
    things: ['plant', 'punchBag', 'radio', 'dumbbells', 'kettlebells', 'lamp', 'trophy', 'bench', 'bell'],
    wall: percent(480, 106, 770),
    easel: percent(1132.5, 479, 165),
    pip: { move: 'lift', style: percent(574, 400, 300) },
    middle: 0.5,
  },
  climbingWall: {
    kind: { type: 'bouldering', sport: null },
    spots: GYM_SPOTS,
    things: ['crashPad', 'chalkBucket', 'shoeRack', 'ropeStand', ...ANYWHERE],
    wall: percent(400, 106, 920),
    easel: percent(1132.5, 479, 165),
    pip: { move: 'climb', style: percent(262, 186, 270) }, // on the holds at the side
    middle: 0.4,
  },
  pool: {
    kind: { type: 'activity', sport: 'swimming' },
    // beside the water
    spots: { ...GYM_SPOTS, right: { feet: [1390, 582], near: 0.95 }, front: { feet: [1095, 676], near: 1 } },
    things: ['sunLounger', 'parasol', 'swimBoards', 'beachBall', ...ANYWHERE],
    wall: percent(400, 106, 920),
    easel: percent(1165, 479, 165),
    pip: { move: 'swim', style: percent(600, 420, 300) },
    middle: 0.5,
  },
  track: {
    kind: { type: 'run', sport: null },
    // clear of the posts
    spots: { ...GYM_SPOTS, left: { feet: [440, 568], near: 0.95 }, right: { feet: [1350, 582], near: 0.95 } },
    things: ['hurdle', 'waterTable', 'runningShoes', 'cones', ...ANYWHERE],
    wall: percent(400, 106, 920),
    easel: percent(1132.5, 479, 165),
    pip: { move: 'run', style: percent(574, 400, 300) },
    middle: 0.5,
  },
  court: {
    kind: { type: 'activity', sport: 'badminton' },
    // on this side of the net
    spots: { ...GYM_SPOTS, left: { feet: [500, 568], near: 0.95 }, right: { feet: [1360, 600], near: 0.95 } },
    things: ['racketStand', 'shuttlecocks', 'umpireChair', 'courtBench', ...ANYWHERE],
    wall: percent(400, 106, 920),
    easel: percent(1132.5, 479, 165),
    pip: { move: 'play', style: percent(600, 400, 300) },
    middle: 0.5,
  },
  camp: {
    kind: { type: 'hike', sport: null },
    spots: { ...GYM_SPOTS, left: { feet: [420, 575], near: 0.95 }, right: { feet: [1355, 582], near: 0.95 } },
    things: ['campfire', 'backpack', 'campChair', 'campStove', ...ANYWHERE],
    wall: percent(400, 66, 920),
    easel: percent(1132.5, 479, 165),
    pip: { move: 'map', style: percent(574, 400, 300) },
    middle: 0.5,
    over: 78,
  },
  yogaGarden: {
    kind: { type: 'activity', sport: 'yoga' },
    spots: { ...GYM_SPOTS, left: { feet: [420, 568], near: 0.95 }, right: { feet: [1345, 582], near: 0.95 } },
    things: ['yogaMats', 'stoneStack', 'singingBowl', 'fountain', ...ANYWHERE],
    wall: percent(400, 106, 920),
    easel: percent(1132.5, 479, 165),
    pip: { move: 'balance', style: percent(581, 388, 300) }, // on the mat
    middle: 0.5,
  },
  punchBag: {
    kind: { type: 'activity', sport: 'muayThai' },
    // clear of the corner posts
    spots: { ...GYM_SPOTS, left: { feet: [440, 575], near: 0.95 }, right: { feet: [1345, 582], near: 0.95 } },
    things: ['gloveStand', 'cornerStool', 'kickPads', 'gong', ...ANYWHERE],
    wall: percent(400, 106, 920),
    easel: percent(1132.5, 479, 165),
    pip: { move: 'box', style: percent(574, 400, 300) },
    middle: 0.5,
    over: 78,
  },
} satisfies Record<Piece, Inside>

export type InsidePlace = keyof typeof INSIDES
export const INSIDE_PLACES = Object.keys(INSIDES) as InsidePlace[]
export const hasInside = (place: Piece): place is InsidePlace => place in INSIDES
export const insideOf = (place: InsidePlace): Inside => INSIDES[place]

// The name on its sign. Behind the punch bag is a whole Muay Thai ring.
export const insideName = (place: InsidePlace) => (place === 'punchBag' ? kindName(INSIDES.punchBag.kind) : i18n.t(`community.things.${place}`))

// What its pictures are called: room-punchBag is the one in the gym
const art = (place: InsidePlace) => (place === 'punchBag' ? 'muayThai' : place)
export const housePicture = (place: InsidePlace) => `room-${art(place)}`

// The colours the wall can have, each with its paint for the picker. They're pictures of the wall, laid over the room's own
// one. The gym's own is the cocoa.
export const WALLS: Record<RoomWall, string> = {
  cocoa: '#86614c',
  peach: '#f7bc96',
  butter: '#f9d88c',
  sage: '#a8c498',
  sky: '#96c2dd',
  lilac: '#c6b2e0',
}
export const WALL_NAMES = Object.keys(WALLS) as RoomWall[]
export function wallPicture(place: InsidePlace, wall: RoomWall) {
  if (!(wall in WALLS)) return null
  if (place === 'gym') return wall === 'cocoa' ? null : `room-wall-${wall}`
  return `room-${art(place)}-wall-${wall}`
}

export const SPOT_NAMES: RoomSpot[] = ['left', 'right', 'front'] // the front one last, so it's painted over the others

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
  crashPad: { width: 185, size: [316, 242] },
  chalkBucket: { width: 125, size: [242, 251] },
  shoeRack: { width: 165, size: [260, 282] },
  ropeStand: { width: 140, size: [234, 299] },
  sunLounger: { width: 215, size: [321, 265] },
  parasol: { width: 165, size: [226, 362] },
  swimBoards: { width: 160, size: [277, 262] },
  beachBall: { width: 120, size: [244, 248] },
  hurdle: { width: 185, size: [271, 206] },
  waterTable: { width: 170, size: [261, 288] },
  runningShoes: { width: 165, size: [271, 235] },
  cones: { width: 160, size: [290, 224] },
  racketStand: { width: 165, size: [271, 304] },
  shuttlecocks: { width: 135, size: [247, 235] },
  umpireChair: { width: 165, size: [244, 348] },
  courtBench: { width: 205, size: [353, 268] },
  campfire: { width: 150, size: [258, 263] },
  backpack: { width: 145, size: [262, 303] },
  campChair: { width: 165, size: [265, 273] },
  campStove: { width: 130, size: [229, 308] },
  yogaMats: { width: 145, size: [268, 302] },
  stoneStack: { width: 115, size: [228, 305] },
  singingBowl: { width: 150, size: [276, 263] },
  fountain: { width: 165, size: [295, 300] },
  gloveStand: { width: 150, size: [261, 329] },
  cornerStool: { width: 150, size: [246, 291] },
  kickPads: { width: 150, size: [286, 267] },
  gong: { width: 165, size: [280, 298] },
}

// Where a thing goes in its spot, or null for an empty one (or a thing this version of the site doesn't know yet)
export function thingStyle(place: InsidePlace, spot: RoomSpot, thing: RoomThing | null) {
  if (!thing || !(thing in THINGS)) return null
  const { feet, near } = INSIDES[place].spots[spot]
  const { width, size } = THINGS[thing]
  const wide = width * near
  return percent(feet[0] - wide / 2, feet[1] - (wide * size[1]) / size[0], wide)
}

// What you can choose for a spot; the last one leaves it empty. In front the tall ones would hide the older sessions.
const TALL: RoomThing[] = ['punchBag', 'parasol', 'umpireChair']
export const thingsFor = (place: InsidePlace, spot: RoomSpot): (RoomThing | null)[] => [
  ...INSIDES[place].things.filter((thing) => spot !== 'front' || !TALL.includes(thing)),
  null,
]

// The mark on the floor where a thing stands, and the box around the spot that you tap
export function spotRing(place: InsidePlace, spot: RoomSpot) {
  const { feet, near } = INSIDES[place].spots[spot]
  const wide = 200 * near
  return percent(feet[0] - wide / 2, feet[1] - wide * 0.27, wide)
}
export function spotBox(place: InsidePlace, spot: RoomSpot) {
  const { feet, near } = INSIDES[place].spots[spot]
  const wide = 200 * near
  return percent(feet[0] - wide / 2, feet[1] - wide * 0.95, wide)
}

// On the wall, one for each older session: a weight plate in the gym, a boxing glove in the ring, a compass at the camp
const PLATES = ['red', 'yellow', 'blue']
export const PLATES_SHOWN = PLATES.length
export const plateAt = (place: InsidePlace, index: number) => ({
  picture: `room-${place === 'gym' ? 'plate' : art(place)}-${PLATES[index]}`,
  style: percent(972, 184 + index * 92, 252),
})

// A long name gets smaller letters, so it stays on the sign. A Chinese character is about as wide as two letters.
export function signSize(name: string) {
  const width = Array.from(name).reduce((sum, letter) => sum + (letter > '\u2e80' ? 1.9 : 1), 0)
  return `calc(var(--k) * ${Math.round(Math.min(52, 484 / width))})`
}

// The sign and the board, for a still picture of a room. On the page itself the utilities room-in and room-board put them
// there.
export const STILL = { sign: percent(712, 37, 285), board: percent(543, 219, 384) }

// What a room needs before its door opens
export const roomPictures = ({ place, room }: VisitedRoom) => [housePicture(place), wallPicture(place, room.wall)].filter((name) => name !== null)

// The middle of a plot: where the island comes closer when you go in
export function plotMiddle(plot: PlotName) {
  const { at, width } = PLOTS[plot]
  return `${(at[0] / ISLE.width) * 100}% ${((at[1] - width * 0.35) / ISLE.height) * 100}%`
}
