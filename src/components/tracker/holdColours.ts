import type { HoldColour } from '../../lib/tracker'

// The swatch for each hold colour, as full class names so Tailwind finds them. Black and white
// get a thin inset ring, so they still show up on a card of their own colour.
export const holdSwatch: Record<HoldColour, string> = {
  red: 'bg-red-500',
  orange: 'bg-orange-500',
  yellow: 'bg-yellow-400',
  green: 'bg-green-500',
  blue: 'bg-blue-500',
  purple: 'bg-purple-500',
  pink: 'bg-pink-500',
  black: 'bg-slate-950 ring-1 ring-slate-500 ring-inset',
  white: 'bg-white ring-1 ring-slate-300 ring-inset',
}
