// Screenshots of the site shown on its own pages, like the tracker screens on its project page.
// Each one is two files, a light and a dark version, so the picture follows the site theme:
// /images/tracker/live gives /images/tracker/live-light.webp and /images/tracker/live-dark.webp.
// They are phone screens, 390 x 844 CSS pixels, saved at twice that for sharp phone screens.

export const SCREEN_WIDTH = 780
export const SCREEN_HEIGHT = 1688
// A desktop screenshot: 1440 x 900 CSS pixels, saved at that size
export const DESKTOP_WIDTH = 1440
export const DESKTOP_HEIGHT = 900

export const screenFile = (src: string, theme: 'light' | 'dark') => `${src}-${theme}.webp`

// Where a phone sits in the gallery, from how far it is from the one in front (offset 0).
// Neighbours slide out to the side, turn away and shrink; two away they fade out. When the one in
// front is a wide desktop screen, its neighbours move a further --wide-shift out so they still peek out.
export function coverflowStyle(offset: number) {
  const distance = Math.abs(offset)
  return {
    transform: `translateX(calc(${offset * 58}% + ${Math.sign(offset)} * var(--wide-shift, 0px))) translateZ(${-distance * 120}px) rotateY(${-Math.sign(offset) * Math.min(distance, 2) * 22}deg) scale(${1 - Math.min(distance, 2) * 0.1})`,
    opacity: distance > 2 ? 0 : 1 - distance * 0.18,
    zIndex: 10 - distance,
  }
}

// The next index in a loop of count items: step 1 for the next one, -1 for the one before
export const wrapIndex = (index: number, step: number, count: number) => (index + step + count) % count

// How far item index is from the active one, going the short way round the loop, so in a gallery of
// five the last screen sits just left of the first: -2, -1, 0, 1 or 2
export function loopOffset(index: number, active: number, count: number) {
  let offset = index - active
  if (offset > count / 2) offset -= count
  if (offset < -count / 2) offset += count
  return offset
}
