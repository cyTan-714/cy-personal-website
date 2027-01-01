import { apiFetch } from './api'
import type { Point } from './island/map'
import type { Cursor, PublicFeed, PublicSession } from './publicTracker'
import type { Sport } from './activities'
import type { VisitedRoom } from './rooms'
import type { SavedSession, SessionType } from './tracker'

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

// ----- Visiting an island (Part 163) -----

// A kind of training its member shares, and its newest session. piece is what it belongs to when that stands on the island;
// null for a kind without one, such as a ride.
export type IslandPlace = { type: SessionType; sport: Sport | null; piece: Piece | null; sessions: number; newest: PublicSession }

export type VisitedIsland = {
  member: { name: string | null; handle: string; isOwner: boolean; avatar?: string | null }
  isYours: boolean
  island: CommunityIsland
  sharedSessions: number
  places: IslandPlace[] // the most recent first
  rooms?: VisitedRoom[] // the places on it you can go inside; an API from before Part 168 doesn't send them
}

// How a name fits on the painted sign. A Chinese character is about as wide as two letters.
export function signFit(title: string) {
  const width = Array.from(title).reduce((sum, letter) => sum + (letter > '\u2e80' ? 1.9 : 1), 0)
  return width > 22 ? 'longest' : width > 16 ? 'long' : undefined
}

// Where an island is on the site. Only members with a handle have one to visit.
export const islandPath = ({ handle }: { handle?: string | null }) => (handle ? `/dashboard/feed/${encodeURIComponent(handle)}` : null)

export const getIsland = (handle: string) => apiFetch<VisitedIsland>(`/api/community/islands/${encodeURIComponent(handle)}`)

export type Kind = Pick<IslandPlace, 'type' | 'sport'>

export const sameKind = (a: Kind | null, b: Kind | null) => a?.type === b?.type && (a?.sport ?? null) === (b?.sport ?? null)

// What a member shares, newest first and a page at a time: everything, or one kind
export function getSharedSessions(handle: string, kind: Kind | null, last?: Cursor) {
  const query = new URLSearchParams()
  if (kind) query.set('type', kind.type)
  if (kind?.sport) query.set('sport', kind.sport)
  if (last) {
    query.set('before', last.startedAt)
    query.set('beforeId', String(last.id))
  }
  const text = query.toString()
  return apiFetch<PublicFeed>(`/api/u/${encodeURIComponent(handle)}/sessions${text ? `?${text}` : ''}`)
}

// ----- Building your own (Part 164) -----

// Your island for building it. built: you saved one yourself; until then it fills itself from what you share, and that's
// what suggested is.
export type MyIsland = { island: CommunityIsland; built: boolean; suggested: CommunityIsland }

export const BUILD_PATH = '/dashboard/build-island' // not under /dashboard/feed/, where a member's handle comes next

export const getMyIsland = () => apiFetch<MyIsland>('/api/community/island')

export const saveMyIsland = (island: CommunityIsland) =>
  apiFetch<MyIsland>('/api/community/island', { method: 'PUT', body: island })

// Back to the one that fills itself
export const clearMyIsland = () => apiFetch<MyIsland>('/api/community/island', { method: 'DELETE' })

export type PlotName = keyof CommunityIsland
export type Thing = House | Piece | Decoration

const HOUSES: House[] = ['orangeRoof', 'blueRoof', 'leafRoof', 'logCabin']
const LARGE: Piece[] = ['gym', 'climbingWall', 'track', 'camp', 'pool', 'court', 'yogaGarden', 'punchBag']
const SMALL: Decoration[] = ['flowers', 'waterfall', 'lamp', 'bicycle']

// What can stand on a plot. null leaves it empty, which every plot but the house's can be.
export function choicesFor(plot: PlotName): (Thing | null)[] {
  if (plot === 'house') return HOUSES
  return plot.startsWith('spot') ? [...SMALL, null] : [...LARGE, null]
}

// What you changed but didn't save yet. auto: let it fill itself.
export type Draft = { island: CommunityIsland; auto: boolean }

export const sameIsland = (a: CommunityIsland, b: CommunityIsland) => PLOT_NAMES.every((plot) => a[plot] === b[plot])

// Kept until the page is loaded again, so a look at another page doesn't lose it. With whose it is: the next member to sign
// in here starts with their own.
let kept: { email: string; draft: Draft } | null = null

export const readDraft = (email: string) => (kept?.email === email ? kept.draft : null)

export function keepDraft(email: string, draft: Draft | null) {
  kept = draft && { email, draft }
}

// ----- The island's picture -----
//
// Everything is in the pixels of isle-base.webp. Each plot has a middle, the line things on it stand on, and how wide they
// are; every piece's picture is used at one size on every plot of its kind.

export const ISLE = { width: 1457, height: 947 }

type Plot = { at: Point; width: number }
export const PLOTS: Record<PlotName, Plot> = {
  backLeft: { at: [427, 345], width: 290 },
  backRight: { at: [1006, 332], width: 285 },
  spotLeft: { at: [190, 456], width: 128 },
  spotRight: { at: [1268, 455], width: 128 },
  house: { at: [714, 508], width: 330 },
  frontLeft: { at: [372, 665], width: 345 },
  frontRight: { at: [1072, 666], width: 350 },
  spotFront: { at: [716, 788], width: 150 },
}
// From the back to the front, which is also the order to paint them in
export const PLOT_NAMES = (Object.keys(PLOTS) as PlotName[]).sort((a, b) => PLOTS[a].at[1] - PLOTS[b].at[1])

const percent = (x: number, y: number, width: number) => ({
  left: `${(x / ISLE.width) * 100}%`,
  top: `${(y / ISLE.height) * 100}%`,
  width: `${(width / ISLE.width) * 100}%`,
})

// The box to tap for a plot, whatever stands there, and the ring on the ground around it
export function plotBox(plot: PlotName) {
  const { at, width } = PLOTS[plot]
  return percent(at[0] - width / 2, at[1] - width * 0.72, width)
}
export function plotRing(plot: PlotName) {
  const { at, width } = PLOTS[plot]
  return percent(at[0] - width * 0.58, at[1] - width * 0.45, width * 1.16)
}

// The mailbox stands beside the path to the house. It's the page's own, not one of the pieces: only a visit has it.
export const MAILBOX = { left: `${((905 - 40) / ISLE.width) * 100}%`, top: `${((640 - 105) / ISLE.height) * 100}%`, width: `${(80 / ISLE.width) * 100}%` }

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
  return PLOT_NAMES.flatMap((plot) => {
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
        style: percent(at[0] - width / 2, at[1] - height, width),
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

// Sessions on this member's island that started after this moment are new to you
export function freshSince(handle: string, visits = readVisits(), now = Date.now()) {
  return Math.max(Date.parse(visits[handle] ?? '') || 0, now - FRESH)
}

export function hasNews({ member, newest }: Neighbour, visits: Visits, now: number) {
  return newest !== null && member.handle !== null && Date.parse(newest.startedAt) > freshSince(member.handle, visits, now)
}

// You're on a neighbour's island. Visits older than a week say nothing any more, so they go.
export function markVisited({ member, newest }: Pick<Neighbour, 'member' | 'newest'>) {
  if (!newest || !member.handle) return
  const recent = Object.entries(readVisits()).filter(([, started]) => Date.parse(started) > Date.now() - FRESH)
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(recent), [member.handle]: newest.startedAt }))
  } catch {
    // no room or no storage: the flag stays up
  }
}
