import { MAX_WEIGHT, MIN_WEIGHT } from './tracker'

// The body-weight ruler under KgStepper: 60 pixels per kilogram, so a tick every 0.1 kg is 6 pixels
// apart, from MIN_WEIGHT at the left edge to MAX_WEIGHT at the right.
export const RULER_PX_PER_KG = 60
const PX_PER_TENTH = RULER_PX_PER_KG / 10

// How wide the whole ruler is: 280 kg of it, 16,800 pixels
export const RULER_WIDTH = (MAX_WEIGHT - MIN_WEIGHT) * RULER_PX_PER_KG

// Every whole kilogram, for the numbers along the ruler
export const RULER_KGS = Array.from({ length: MAX_WEIGHT - MIN_WEIGHT + 1 }, (_, index) => MIN_WEIGHT + index)

// How far the ruler scrolls to put a weight in the middle
export function rulerOffset(kg: number) {
  return Math.round((Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, kg)) - MIN_WEIGHT) * RULER_PX_PER_KG)
}

// The weight in the middle when the ruler is scrolled this far, snapped to the nearest 0.1 kg
export function rulerKg(offset: number) {
  const tenths = Math.round(offset / PX_PER_TENTH)
  return Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, Math.round(MIN_WEIGHT * 10 + tenths) / 10))
}
