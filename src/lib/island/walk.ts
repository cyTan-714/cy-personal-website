import { headingFor, turnTowards } from '../pip/guide'
import { PATHS, STANDS, TRACK, type Point, type Stand } from './map'

// Pip's walk over the island (Part 135). The paths are a little road network: every corner knows its
// neighbours, and Pip takes the shortest way along them. Pip never leaves the lines, also when you change
// your mind while Pip is on the way.

const WALK = { slowest: 130, fastest: 330, seconds: 2.3 } // a long walk goes faster, so it takes about 2.3 seconds
const JOG = 120 // around the track, in painting pixels a second

type Corner = { at: Point; next: Corner[] }

const between = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

const corners = new Map<string, Corner>()
function cornerAt(at: Point): Corner {
  const key = at.join()
  let corner = corners.get(key)
  if (!corner) {
    corner = { at, next: [] }
    corners.set(key, corner)
  }
  return corner
}
for (const line of [...PATHS, [...TRACK, TRACK[0]]]) {
  for (let i = 1; i < line.length; i++) {
    const a = cornerAt(line[i - 1])
    const b = cornerAt(line[i])
    a.next.push(b)
    b.next.push(a)
  }
}
const LAP = TRACK.map(cornerAt)

// How far every corner is from one of them, along the paths (Dijkstra's shortest paths: always go on from
// the nearest corner that's still open)
function distancesFrom(start: Corner) {
  const far = new Map<Corner, number>([[start, 0]])
  const open = new Set([start])
  while (open.size > 0) {
    let nearest: Corner | null = null
    for (const corner of open) if (!nearest || far.get(corner)! < far.get(nearest)!) nearest = corner
    if (!nearest) break
    open.delete(nearest)
    for (const next of nearest.next) {
      const distance = far.get(nearest)! + between(nearest.at, next.at)
      if (distance < (far.get(next) ?? Infinity)) {
        far.set(next, distance)
        open.add(next)
      }
    }
  }
  return far
}

export type Walker = {
  at: Point
  heading: number // which way Pip faces, as in Pip3dPose
  moving: 'walk' | 'jog' | null
  arrivedAt: number // on Pip's own clock, in seconds: when Pip got to where it stands
  clock: number
  goTo: (stand: Stand, jump?: boolean) => void // jump: be there at once, for visitors who asked for less motion
  step: (seconds: number, jump?: boolean, rest?: boolean) => void // rest: stop jogging for a moment
}

export function createWalker(start: Stand): Walker {
  let stand = start
  // The two corners Pip is between, so a new walk always starts along the line Pip is on
  let from = cornerAt(STANDS[start])
  let to = from
  let way: Corner[] = []
  let speed = WALK.slowest
  let lap = 0

  const pip: Walker = {
    at: [...STANDS[start]],
    heading: 0.2,
    moving: start === 'track' ? 'jog' : null, // opened at the track: Pip is already running
    arrivedAt: 0,
    clock: 0,

    goTo(next, jump = false) {
      if (next === stand) return
      stand = next
      const goal = cornerAt(STANDS[next])
      if (jump) {
        pip.at = [...goal.at]
        from = to = goal
        way = []
        pip.moving = null
        pip.arrivedAt = pip.clock
        return
      }
      const far = distancesFrom(goal)
      const via = (corner: Corner) => between(pip.at, corner.at) + far.get(corner)!
      const first = via(from) < via(to) ? from : to
      const total = via(first)
      way = [first]
      for (let corner = first; corner !== goal; way.push(corner)) {
        corner = corner.next.reduce((best, one) => (between(corner.at, one.at) + far.get(one)! < between(corner.at, best.at) + far.get(best)! ? one : best))
      }
      if (first === from) [from, to] = [to, from] // turning back
      speed = Math.max(WALK.slowest, Math.min(total / WALK.seconds, WALK.fastest))
      pip.moving = 'walk'
    },

    step(seconds, jump = false, rest = false) {
      pip.clock += seconds
      let facing = 0.2 // standing, Pip looks at us
      let left = (pip.moving === 'jog' ? (rest ? 0 : JOG) : speed) * seconds
      while (pip.moving && left > 0) {
        if (way.length === 0) {
          // At the track, Pip goes on for laps; anywhere else, this is it
          if (stand !== 'track' || jump) {
            pip.moving = null
            pip.arrivedAt = pip.clock
            break
          }
          lap = pip.moving === 'jog' ? (lap + 1) % LAP.length : 1
          pip.moving = 'jog'
          way = [LAP[lap]]
          to = LAP[lap]
        }
        const goal = way[0].at
        const distance = between(pip.at, goal)
        if (distance > left) {
          const dx = ((goal[0] - pip.at[0]) / distance) * left
          const dy = ((goal[1] - pip.at[1]) / distance) * left
          pip.at = [pip.at[0] + dx, pip.at[1] + dy]
          facing = headingFor(dx, dy)
          left = 0
        } else {
          pip.at = [...goal]
          left -= distance
          from = way[0]
          way = way.slice(1)
          to = way[0] ?? from
          facing = pip.heading
        }
      }
      pip.heading = turnTowards(pip.heading, facing, seconds * 9)
    },
  }
  return pip
}
