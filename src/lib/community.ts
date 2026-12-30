import { apiFetch } from './api'
import type { Point } from './island/map'
import type { SavedSession } from './tracker'

// The Community's neighbourhood (Parts 160 and 162; CommunityIslandEndpoints.cs in the API): every member with a handle who
// shares something has a small island there. It has nothing to do with the big island on Home.

export type House = 'orangeRoof' | 'blueRoof' | 'leafRoof' | 'logCabin'
export type Piece = 'gym' | 'climbingWall' | 'pool' | 'track' | 'court' | 'camp' | 'yogaGarden' | 'punchBag'
export type Decoration = 'flowers' | 'waterfall' | 'lamp' | 'bicycle'

// What stands where: null is an empty plot
export type CommunityIsland = {
  house: House
  backLeft: Piece | null
  backRight: Piece | null
  frontLeft: Piece | null
  frontRight: Piece | null
  spotLeft: Decoration | null
  spotRight: Decoration | null
  spotFront: Decoration | null
}

export type Neighbour = {
  member: { name: string | null; handle: string | null; isOwner: boolean; avatar?: string | null } // never an email
  island: CommunityIsland
  sharedSessions: number // only the ones you're allowed to see
  newest: Pick<SavedSession, 'type' | 'sport' | 'startedAt'> | null
}

export type NeighbourhoodPage = {
  you: Neighbour
  neighbours: Neighbour[] // whoever trained most recently first
  count: number // on all pages together
}

export const NEIGHBOURS_LOADED = 10 // at a time

// A page of neighbours, all of them or the ones whose name or handle has `search` in it
export function getNeighbours(page: number, search: string) {
  const query = new URLSearchParams({ page: String(page), size: String(NEIGHBOURS_LOADED) })
  if (search) query.set('search', search)
  return apiFetch<NeighbourhoodPage>(`/api/community/islands?${query}`)
}

// ----- The island's picture -----
//
// Everything is in the pixels of isle-base.webp. Each plot has a middle, the line things on it stand on, and how wide they
// are; every piece's picture is used at one size on every plot of its kind.

export const ISLE = { width: 1457, height: 947 }

type Plot = { at: Point; width: number }
const PLOTS: Record<keyof CommunityIsland, Plot> = {
  backLeft: { at: [427, 345], width: 290 },
  backRight: { at: [1006, 332], width: 285 },
  spotLeft: { at: [190, 456], width: 128 },
  spotRight: { at: [1268, 455], width: 128 },
  house: { at: [714, 508], width: 330 },
  frontLeft: { at: [372, 665], width: 345 },
  frontRight: { at: [1072, 666], width: 350 },
  spotFront: { at: [716, 788], width: 150 },
}

// Each picture's own size, and how much of its plot it fills
const PIECES: Record<House | Piece | Decoration, { size: [width: number, height: number]; fill?: number }> = {
  orangeRoof: { size: [328, 294] },
  blueRoof: { size: [322, 286] },
  leafRoof: { size: [293, 282] },
  logCabin: { size: [315, 274] },
  gym: { size: [343, 242] },
  climbingWall: { size: [303, 239], fill: 0.86 },
  pool: { size: [343, 261] },
  track: { size: [340, 215] },
  court: { size: [345, 187] },
  camp: { size: [337, 298], fill: 0.95 },
  yogaGarden: { size: [356, 265], fill: 0.98 },
  punchBag: { size: [314, 239], fill: 0.86 },
  flowers: { size: [301, 206] },
  waterfall: { size: [334, 240], fill: 1.05 },
  lamp: { size: [242, 288], fill: 0.72 },
  bicycle: { size: [346, 173], fill: 1.08 },
}

// What stands on an island, from the back to the front, placed in % of its picture
export function piecesOn(island: CommunityIsland) {
  return (Object.keys(PLOTS) as (keyof CommunityIsland)[])
    .sort((a, b) => PLOTS[a].at[1] - PLOTS[b].at[1])
    .flatMap((plot) => {
      const piece = island[plot]
      // a piece this version of the site doesn't know yet leaves its plot empty
      if (!piece || !(piece in PIECES)) return []
      const { at, width: room } = PLOTS[plot]
      const { size, fill = 1 } = PIECES[piece]
      const width = room * fill
      const height = (width * size[1]) / size[0]
      return [
        {
          plot,
          piece,
          style: {
            left: `${((at[0] - width / 2) / ISLE.width) * 100}%`,
            top: `${((at[1] - height) / ISLE.height) * 100}%`,
            width: `${(width / ISLE.width) * 100}%`,
          },
        },
      ]
    })
}

// ----- Something new -----
//
// A flag stands on a neighbour's island when they shared something in the last week that you haven't been over to see. Which
// islands you visited, and what was newest then, is kept in this browser only.

const KEY = 'cy-islands-visited'
const FRESH = 7 * 24 * 60 * 60 * 1000

type Visits = Record<string, string> // handle: when the newest session you saw there started

export function readVisits(): Visits {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return saved && typeof saved === 'object' ? (saved as Visits) : {}
  } catch {
    return {}
  }
}

export function hasNews({ member, newest }: Neighbour, visits: Visits, now: number) {
  if (!newest || !member.handle) return false
  const started = Date.parse(newest.startedAt)
  const seen = Date.parse(visits[member.handle] ?? '') || 0
  return started > Math.max(seen, now - FRESH)
}

// You're on your way to a neighbour. Visits older than a week say nothing any more, so they go.
export function markVisited({ member, newest }: Neighbour) {
  if (!newest || !member.handle) return
  const recent = Object.entries(readVisits()).filter(([, started]) => Date.parse(started) > Date.now() - FRESH)
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(recent), [member.handle]: newest.startedAt }))
  } catch {
    // no room or no storage: the flag stays up
  }
}
