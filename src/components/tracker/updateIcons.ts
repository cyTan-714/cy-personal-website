import type { UpdateIcon } from '../../content/types'
import { SPORT_COLOURS } from './sportColours'
import { SPORT_ICONS, TRAINED_ICON } from '../../lib/sportIcons'

const accent = 'bg-accent-100 text-accent-700 dark:bg-accent-400/15 dark:text-accent-400'

// The icons of the "What's new" entries that aren't a sport: a path on a 24 x 24 grid (like
// lib/sportIcons) and the colours of its square
const OTHER_ICONS: Record<Exclude<UpdateIcon, keyof typeof SPORT_ICONS>, { path: string; colour: string }> = {
  add: { path: SPORT_ICONS.other, colour: SPORT_COLOURS.cycling },
  trained: { path: TRAINED_ICON, colour: accent },
  // The island's (Part 140): a young plant, a compass, and a clock turned back
  grow: {
    path: 'M7 20h10M10 20c5.5-2.5.8-6.4 3-10M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8ZM14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2Z',
    colour: SPORT_COLOURS.badminton,
  },
  find: { path: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z', colour: SPORT_COLOURS.cycling },
  before: { path: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2', colour: accent },
  // The neighbourhood's (Part 166): two people, a house, and a letter
  visit: {
    path: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    colour: SPORT_COLOURS.cycling,
  },
  build: { path: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM9 21v-7h6v7', colour: SPORT_COLOURS.badminton },
  note: { path: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM2.5 6.5 12 13l9.5-6.5', colour: accent },
  // For a feature without a picture of its own
  sparkle: { path: 'M12 3c.5 5.2 3.8 8.5 9 9-5.2.5-8.5 3.8-9 9-.5-5.2-3.8-8.5-9-9 5.2-.5 8.5-3.8 9-9Z', colour: accent },
}

export function updateIcon(icon: UpdateIcon) {
  return icon in SPORT_ICONS
    ? { path: SPORT_ICONS[icon as keyof typeof SPORT_ICONS], colour: SPORT_COLOURS[icon as keyof typeof SPORT_COLOURS] }
    : OTHER_ICONS[icon as keyof typeof OTHER_ICONS]
}
