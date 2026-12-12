import { distanceBetween } from './gpx'
import type { RoutePoint } from './tracker'

// Draws a route as a line in a box: the points turned into x and y, fitted to the box with the same
// scale both ways, so the shape isn't stretched. Over the few kilometres of a run, the Earth is flat
// enough to treat longitude and latitude as x and y, once longitude is narrowed by how far north it is.

// More points than this don't show at the size the outline is drawn, so only every few are drawn
const MAX_DRAWN = 600

// A point that starts with its latitude and longitude (a route's point, or an outline's [lat, lon])
export type LatLon = readonly [number, number, ...unknown[]]

// The pieces of a route as [x, y] in a box, all with the same scale (both ways) so they keep their
// places to each other, centred. One piece for a whole route; more for what others see, where privacy
// zones cut gaps in it. The share card draws these on its canvas, and piecesPath turns them into SVG.
export function fitPieces(pieces: readonly (readonly LatLon[])[], width: number, height: number, padding = 6): [number, number][][] {
  const kept = pieces.filter((piece) => piece.length > 1)
  const total = kept.reduce((sum, piece) => sum + piece.length, 0)
  if (total < 2) return []
  const every = Math.max(1, Math.ceil(total / MAX_DRAWN))
  const drawn = kept.map((piece) => piece.filter((_, index) => index % every === 0 || index === piece.length - 1))
  const narrow = Math.cos((drawn[0][0][0] * Math.PI) / 180)
  const all = drawn.flat()
  const xs = all.map((point) => point[1] * narrow)
  const ys = all.map((point) => -point[0]) // north is up
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const spanX = Math.max(...xs) - minX || 1e-9
  const spanY = Math.max(...ys) - minY || 1e-9
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY)
  // Centred in the box
  const offsetX = (width - spanX * scale) / 2
  const offsetY = (height - spanY * scale) / 2
  return drawn.map((piece) => piece.map((point) => [(point[1] * narrow - minX) * scale + offsetX, (-point[0] - minY) * scale + offsetY]))
}

// The pieces as one SVG path: each piece starts with M (move, no line), so the gaps stay gaps
export function piecesPath(pieces: readonly (readonly LatLon[])[], width: number, height: number, padding = 6) {
  return fitPieces(pieces, width, height, padding)
    .map((piece) => piece.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''))
    .join('')
}

// A whole route as an SVG path
export function outlinePath(points: readonly LatLon[], width: number, height: number, padding = 6) {
  return piecesPath([points], width, height, padding)
}

// More points than this don't show in the elevation profile, so only every few are drawn
const MAX_PROFILE = 400
// A flat run still gets this much height range, so a few metres of road don't look like a mountain
const MIN_RISE_M = 20

export type ElevationProfile = {
  line: string // the profile's line, as SVG path data
  area: string // the same line closed along the bottom, for the shading under it
  lowM: number
  highM: number
  distanceM: number
}

// A route's height along its length, drawn in a box: distance from the start goes across, height up.
// Null when the route has no heights (a file without them).
export function elevationProfile(points: readonly RoutePoint[], width: number, height: number, padding = 4): ElevationProfile | null {
  if (points.length < 2 || points.some((point) => point[2] === null)) return null
  const along = [0]
  for (let index = 1; index < points.length; index++) {
    const [lat1, lon1] = points[index - 1]
    const [lat2, lon2] = points[index]
    along.push(along[index - 1] + distanceBetween(lat1, lon1, lat2, lon2))
  }
  const distanceM = along[along.length - 1]
  if (distanceM <= 0) return null
  const heights = points.map((point) => point[2] as number)
  const lowM = Math.min(...heights)
  const highM = Math.max(...heights)
  const rise = Math.max(highM - lowM, MIN_RISE_M)
  const every = Math.max(1, Math.ceil(points.length / MAX_PROFILE))
  const drawn = points.map((_, index) => index).filter((index) => index % every === 0 || index === points.length - 1)
  const line = drawn
    .map((index, k) => {
      const x = (along[index] / distanceM) * width
      const y = height - padding - ((heights[index] - lowM) / rise) * (height - padding * 2)
      return `${k === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join('')
  return { line, area: `${line}L${width} ${height}L0 ${height}Z`, lowM, highM, distanceM }
}
