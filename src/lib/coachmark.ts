// Where a guide pop-up (Coachmark) goes. Kept apart from the component so it's plain sums that are
// easy to check: give it the ring around the item, the pop-up's size and the screen's, get back where
// the pop-up sits and where its arrow points.

export type Box = { left: number; top: number; width: number; height: number }
export type Side = 'right' | 'below' | 'above' | 'none'
export type Placement = { left: number; top: number; side: Side; arrow: number } // arrow: px along the side that faces the item

export const RING_PAD = 6 // the ring sits this far outside the item
export const GAP = 14 // between the ring and the pop-up; the arrow sits in it
export const EDGE = 12 // the pop-up keeps this far from the screen's edges
export const WIDE = 640 // from here (Tailwind's sm) the pop-up may sit beside the item
const ARROW_INSET = 24 // the arrow stays this far from the pop-up's corners

// How wide the pop-up is: 340px beside the item on a wide screen; on a phone the screen less its edges,
// up to 400px
export function popupWidth(screenWidth: number) {
  return screenWidth >= WIDE ? 340 : Math.min(400, screenWidth - EDGE * 2)
}

// Beside the item on a wide screen when there's room, else below it, else above it, else at the
// bottom of the screen with no arrow (a short phone and a tall item: it covers the item's end)
export function placePopup(ring: Box, size: { width: number; height: number }, screen: { width: number; height: number }): Placement {
  const centreX = ring.left + ring.width / 2
  const centreY = ring.top + ring.height / 2
  const fitX = (left: number) => Math.min(Math.max(left, EDGE), screen.width - size.width - EDGE)
  const fitY = (top: number) => Math.min(Math.max(top, EDGE), screen.height - size.height - EDGE)
  const arrowAt = (at: number, length: number) => Math.min(Math.max(at, ARROW_INSET), length - ARROW_INSET)

  const besideLeft = ring.left + ring.width + GAP
  if (screen.width >= WIDE && besideLeft + size.width + EDGE <= screen.width) {
    const top = fitY(centreY - size.height / 2)
    return { left: besideLeft, top, side: 'right', arrow: arrowAt(centreY - top, size.height) }
  }
  const belowTop = ring.top + ring.height + GAP
  if (belowTop + size.height + EDGE <= screen.height) {
    const left = fitX(centreX - size.width / 2)
    return { left, top: belowTop, side: 'below', arrow: arrowAt(centreX - left, size.width) }
  }
  const aboveTop = ring.top - GAP - size.height
  if (aboveTop >= EDGE) {
    const left = fitX(centreX - size.width / 2)
    return { left, top: aboveTop, side: 'above', arrow: arrowAt(centreX - left, size.width) }
  }
  return { left: fitX(centreX - size.width / 2), top: screen.height - size.height - EDGE, side: 'none', arrow: 0 }
}

// How far to scroll so the item and its pop-up are both on screen: together in the middle, but the
// item never closer to the top than 72px (the bar that stays at the top on phones). Beside the item,
// only the taller of the two counts.
export function scrollFor(item: Box, popup: { width: number; height: number }, screen: { width: number; height: number }) {
  const beside = screen.width >= WIDE && item.left + item.width + GAP + popup.width + EDGE <= screen.width
  const block = beside ? Math.max(item.height, popup.height) : item.height + GAP + popup.height
  const wantedTop = Math.max(72, (screen.height - block) / 2)
  return item.top - wantedTop
}
