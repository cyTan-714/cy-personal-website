import type { UpdateIcon } from '../../content/types'
import { SPORT_COLOURS } from './sportColours'
import { SPORT_ICONS, TRAINED_ICON } from '../../lib/sportIcons'

const accent = 'bg-accent-100 text-accent-700 dark:bg-accent-400/15 dark:text-accent-400'

// The icons of the "What's new" entries that aren't a sport: a path on a 24 x 24 grid (like
// lib/sportIcons) and the colours of its square
const OTHER_ICONS: Record<Exclude<UpdateIcon, keyof typeof SPORT_ICONS>, { path: string; colour: string }> = {
  add: { path: SPORT_ICONS.other, colour: SPORT_COLOURS.cycling },
  trained: { path: TRAINED_ICON, colour: accent },
  // For a feature without a picture of its own
  sparkle: { path: 'M12 3c.5 5.2 3.8 8.5 9 9-5.2.5-8.5 3.8-9 9-.5-5.2-3.8-8.5-9-9 5.2-.5 8.5-3.8 9-9Z', colour: accent },
}

export function updateIcon(icon: UpdateIcon) {
  return icon in SPORT_ICONS
    ? { path: SPORT_ICONS[icon as keyof typeof SPORT_ICONS], colour: SPORT_COLOURS[icon as keyof typeof SPORT_COLOURS] }
    : OTHER_ICONS[icon as keyof typeof OTHER_ICONS]
}
