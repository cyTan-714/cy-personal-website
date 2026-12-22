import type { Vec3 } from './pip3d'

// The camera that looks at 3D Pip: straight ahead and a little above, with no perspective, so things
// further away don't get smaller. Kept apart from pip3d.ts, which the pages only download when they need it.
export const VIEW = 1.34 // half the height of the picture, in Pip's units (Pip is about 2 tall)
export const LOOK_AT = 1 // the height it looks at
export const TILT = 0.27 // how far above Pip it is, in radians

// Where a point beside Pip lands in a square picture (size in pixels), for the small things drawn on top
export function toPicture([x, y, z]: Vec3, size: number, view = VIEW, above = TILT): [number, number] {
  const up = (y - LOOK_AT) * Math.cos(above) - z * Math.sin(above)
  return [((x / view + 1) / 2) * size, ((1 - up / view) / 2) * size]
}
