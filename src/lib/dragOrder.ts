// The arithmetic behind dragging a list into a new order (see useDragReorder): where the dragged item
// would land, how far the others move aside to make room, and the list with the item moved.

// Where a dragged item would land: the last place whose middle it has passed. centers are the items'
// middles, measured when the drag started; dy is how far the item has moved since (up is negative).
export function dropIndex(centers: number[], from: number, dy: number) {
  const moved = centers[from] + dy
  let to = from
  while (to < centers.length - 1 && moved > centers[to + 1]) to++
  while (to > 0 && moved < centers[to - 1]) to--
  return to
}

// How far another item moves while one is dragged from `from` to `to`: the items in between step
// aside by the dragged item's size (its height plus the gap), up or down; the rest stay put
export function shiftOf(index: number, from: number, to: number, size: number) {
  if (from < to && index > from && index <= to) return -size
  if (from > to && index >= to && index < from) return size
  return 0
}

// The list with the item at `from` moved to `to`
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}
