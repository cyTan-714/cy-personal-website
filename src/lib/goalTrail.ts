import { goalProgress, type GoalDirection } from './tracker'

// The two trails on the goal page (Part 149), in their pictures' own pixels: where Pip's feet go, from the start to the
// flag, and how big Pip is there. Pip only ever walks along these, stone by stone.
type Step = readonly [x: number, y: number, size: number]

// Phones and tablets: the eight paw-print stones up the hill. The last step is beside the flag, not in front of it.
export const HILL: readonly Step[] = [
  [194, 846, 389],
  [320, 794, 380],
  [447, 752, 371],
  [571, 714, 361],
  [694, 672, 352],
  [813, 628, 342],
  [921, 580, 333],
]

// Computers: from the campsite over the bridge and up the mountain, smaller the further away. It starts on the third
// stone, so Pip doesn't stand in front of the Start sign.
export const MOUNTAIN: readonly Step[] = [
  [484, 594, 166],
  [556, 566, 162],
  [628, 536, 158],
  [704, 518, 154],
  [775, 510, 150],
  [842, 502, 146],
  [962, 484, 140],
  [1068, 440, 132],
  [1117, 420, 128],
  [1168, 396, 124],
  [1178, 373, 121],
  [1165, 346, 117],
  [1136, 318, 111],
  [1134, 298, 107],
]

// The place part of the way along a trail, 0 to 1, measured in distance walked
export function alongTrail(trail: readonly Step[], share: number): Step {
  const lengths = trail.slice(1).map(([x, y], index) => Math.hypot(x - trail[index][0], y - trail[index][1]))
  let left = Math.min(1, Math.max(0, share)) * lengths.reduce((sum, length) => sum + length, 0)
  for (const [index, length] of lengths.entries()) {
    if (left <= length) {
      const part = left / length
      const between = (axis: 0 | 1 | 2) => trail[index][axis] + (trail[index + 1][axis] - trail[index][axis]) * part
      return [between(0), between(1), between(2)]
    }
    left -= length
  }
  return trail[trail.length - 1]
}

// How far along the trail Pip stands for the goal on the boards, saved or not: the part of the way from the start to the
// target. Keeping your weight has no way to go, so Pip is at the flag; a target that doesn't fit yet leaves Pip at the start.
export function trailShare(direction: GoalDirection | null, startKg: number, targetKg: number | null, currentKg: number, fits: boolean) {
  if (direction === 'keep') return 1
  if (direction === null || targetKg === null || !fits) return 0
  return goalProgress({ direction, startKg, targetKg, startDate: '', targetDate: null }, currentKg).share
}
