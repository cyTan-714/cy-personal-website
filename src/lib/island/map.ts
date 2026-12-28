import type { HiddenPlace, Island, IslandPlace, IslandSize, IslandUnlock } from '../tracker'

// The map of Pip's Training Island (Part 135): where every picture, place and path is. Phones and computers
// share it. Everything is in the pixels of the island's painting, 1448 wide and 1086 tall.

export type Point = [x: number, y: number]
export type Box = [x: number, y: number, width: number, height: number]

export const PAINTING = { width: 1448, height: 1086 }
const PICTURES = '/images/island/v1' // new art goes into v2: browsers keep these for a year (public/_headers)

// Where Pip can go on the island: beside each place, on a path
export type Stand = 'home' | 'gym' | 'wall' | 'pool' | 'track'

type PlaceOnMap = {
  see: { at: Point; width: number } // what a close-up shows: its middle, and how much of the painting fits across
  pin: Point // where its name goes on the whole map
  stand: Stand
  colour: string // the painting has its own colours, so the pins don't follow the member's accent
}

// From left to right, so a swipe follows the island
export const PLACES = ['peaks', 'gym', 'home', 'bay', 'circuit'] as const satisfies readonly IslandPlace[]

export const PLACE_ON_MAP: Record<IslandPlace, PlaceOnMap> = {
  peaks: { see: { at: [712, 190], width: 520 }, pin: [690, 165], stand: 'wall', colour: '#7657d6' },
  gym: { see: { at: [325, 545], width: 450 }, pin: [320, 470], stand: 'gym', colour: '#c9501a' },
  home: { see: { at: [722, 540], width: 450 }, pin: [700, 425], stand: 'home', colour: '#a8433f' },
  bay: { see: { at: [1135, 570], width: 450 }, pin: [1125, 480], stand: 'pool', colour: '#0f7f92' },
  circuit: { see: { at: [712, 825], width: 600 }, pin: [712, 775], stand: 'track', colour: '#25794f' },
}

// ----- Pictures -----
//
// The base is the whole starter island. A place that has grown, and a hidden place that was found, is a
// cut-out laid over it. The files are named after the API's words.

export const BASE_BOX: Box = [64, 18, 1296, 1047]
const GROWN_BOX: Record<IslandPlace, Box> = {
  gym: [159, 374, 367, 339],
  home: [569, 384, 243, 218],
  bay: [964, 394, 377, 352],
  circuit: [414, 679, 597, 278],
  peaks: [689, 0, 281, 303],
}
export const HIDDEN_BOX: Record<HiddenPlace, Box> = {
  forestTrail: [241, 75, 153, 171],
  waterfall: [966, 141, 156, 131],
  lookout: [1061, 187, 161, 135],
  campsite: [1117, 697, 175, 139],
  muayThaiCorner: [223, 619, 121, 113],
  yogaGarden: [791, 493, 147, 157],
  cyclingPath: [494, 776, 116, 110],
  badmintonCourt: [819, 779, 109, 107],
}
// The clubhouse, its trees and the back lamps once more, to stand in front of Pip on the far side of the track
export const FRONT_BOX: Box = [552, 712, 318, 88]
export const farSide = (y: number) => y >= 740 && y <= 800
// Where the clubhouse hides Pip
export const behindClubhouse = ([x, y]: Point) => farSide(y) && x > FRONT_BOX[0] && x < FRONT_BOX[0] + FRONT_BOX[2]

// waiting: it isn't there yet, but its picture downloads already. new: it appears now, one after the other.
// old: a new one takes its place.
export type IslandPicture = { name: string; box: Box; state?: 'waiting' | 'new' | 'old'; turn?: number }

// Where a cut-out sits in the island, in % of the painting: the style of an <img> laid over it
export const boxStyle = ([x, y, width, height]: Box) => ({
  left: `${(x / PAINTING.width) * 100}%`,
  top: `${(y / PAINTING.height) * 100}%`,
  width: `${(width / PAINTING.width) * 100}%`,
  height: `${(height / PAINTING.height) * 100}%`,
})

export const pictureUrl = (name: string, night: boolean) => `${PICTURES}/${night ? 'night' : 'day'}/${name}.webp`
export const STILL_PIP = `${PICTURES}/pip.webp`

// An API from before Part 134 sends no island: then it's the starter island
export const sizeOf = (island: Island | undefined, place: IslandPlace): IslandSize =>
  island?.places.find((one) => one.place === place)?.size ?? 'starter'

// The pictures this member's island is made of, bottom to top. What's waiting to be shown stays hidden, and
// what's fresh is appearing right now (lib/island/moments).
export function picturesOf(island: Island | undefined, waiting: IslandUnlock[] = [], fresh: IslandUnlock[] = []): IslandPicture[] {
  const pictures: IslandPicture[] = [{ name: 'base', box: BASE_BOX }]
  let turn = 0
  for (const place of PLACES) {
    const size = sizeOf(island, place)
    if (size === 'starter') continue
    const box = GROWN_BOX[place]
    const medium: IslandUnlock = `${place}Medium`
    const full: IslandUnlock = `${place}Full`
    const now = { name: `${place}-${size}`, box }
    const isIn = (list: IslandUnlock[]) => list.includes(medium) || list.includes(full)
    const isWaiting = isIn(waiting)
    const isFresh = !isWaiting && isIn(fresh)
    const mine = isFresh ? turn++ : undefined
    // From medium to full: the medium one stays until the full one covers it
    if (size === 'full' && (isWaiting || isFresh) && ![...waiting, ...fresh].includes(medium)) {
      pictures.push({ name: `${place}-medium`, box, state: isFresh ? 'old' : undefined, turn: mine })
    }
    pictures.push(isWaiting ? { ...now, state: 'waiting' } : isFresh ? { ...now, state: 'new', turn: mine } : now)
  }
  for (const name of island?.found ?? []) {
    // a hidden place this version of the site doesn't know yet is left out
    if (!(name in HIDDEN_BOX)) continue
    const now = { name, box: HIDDEN_BOX[name] }
    pictures.push(waiting.includes(name) ? { ...now, state: 'waiting' } : fresh.includes(name) ? { ...now, state: 'new', turn: turn++ } : now)
  }
  return pictures
}

// ----- Paths -----
//
// Pip only moves along these lines, drawn over the middle of the painted paths. Lines meet where they share a point.

export const PATHS: Point[][] = [
  // home to the main path
  [[702, 634], [714, 650], [716, 676]],
  // the main path to the left, then on to the gym
  [[716, 676], [660, 678], [610, 679], [560, 683], [530, 687], [507, 669]],
  [[507, 669], [497, 650], [484, 634], [462, 626], [430, 618], [412, 608]],
  // up the left side, then to the climbing wall
  [[497, 650], [503, 628], [516, 608], [526, 588], [530, 565], [524, 542], [514, 520], [505, 500], [500, 478], [507, 452], [526, 426], [548, 404], [565, 386]],
  [[565, 386], [592, 372], [625, 362], [660, 354], [692, 350], [708, 336], [718, 314], [735, 296]],
  // the main path to the right, then to the pool
  [[716, 676], [770, 678], [820, 681], [862, 687], [900, 690], [930, 682], [952, 666], [968, 645]],
  [[968, 645], [990, 637], [1012, 634], [1030, 628]],
  // down to the track, on the right and on the left
  [[900, 690], [918, 703], [928, 722], [939, 745], [943, 768], [939, 796]],
  [[530, 687], [520, 704], [508, 724], [492, 746], [479, 768], [484, 789]],
]

// One lap, clockwise from the right-hand way in
export const TRACK: Point[] = [
  [939, 796], [957, 815], [963, 838], [956, 861], [935, 883], [900, 903], [855, 916], [785, 922],
  [711, 923], [638, 922], [568, 916], [522, 903], [484, 883], [461, 860], [452, 836], [461, 810],
  [484, 789], [519, 771], [561, 760], [617, 757], [712, 757], [802, 757], [851, 760], [900, 773],
]

export const STANDS: Record<Stand, Point> = {
  home: [702, 634],
  gym: [412, 608],
  wall: [735, 296],
  pool: [1030, 628],
  track: [939, 796],
}
