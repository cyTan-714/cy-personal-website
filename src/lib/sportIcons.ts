import type { ActivityIcon, Sport } from './activities'
import { pictureUrl } from './island/map'

// The pictures of the other sports, as SVG paths on a 24 x 24 grid like the site's other line icons.
// They're plain text rather than components, so the share card (drawn on a canvas) can use the same ones.
export const SPORT_ICONS: Record<Sport, string> = {
  // A shuttlecock
  badminton:
    'M7.7 12.96L12.11 16.4L10.88 17.98A2.8 2.8 0 0 1 6.47 14.53ZM7.7 12.96L10.67 2.33C12.6 1.81 14.63 2.63 15.17 4.2C16.88 4.13 18.45 5.37 18.8 7.03C20.46 7.19 21.74 8.95 21.7 10.95L12.11 16.4M9.08 14.03L15.17 4.2M10.73 15.33L18.8 7.03',
  // A swimmer over the water
  swimming:
    'M15.7 8.2a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0ZM3.8 14.3l6-3.9L7.6 7.2 12.5 4.8 16.7 12.9M2 18.2c1.7 0 1.7 1.5 3.33 1.5s1.67-1.5 3.33-1.5 1.67 1.5 3.34 1.5 1.67-1.5 3.33-1.5 1.67 1.5 3.33 1.5S20.3 18.2 22 18.2',
  // A boxing glove
  muayThai:
    'M8 15.5V8.3A4.8 4.8 0 0 1 12.8 3.5h1.4A4.8 4.8 0 0 1 19 8.3v2.6c0 1.9-1 3-1.7 4.6ZM8 8.2H6.7a2.7 2.7 0 0 0 0 5.4h3.7a2.2 2.2 0 0 0 2.2-2.2M8 15.5h9.3v3.9a1.1 1.1 0 0 1-1.1 1.1H9.1A1.1 1.1 0 0 1 8 19.4Z',
  // A bike and its rider
  cycling:
    'M15 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0ZM2 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0ZM14 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0ZM12 17.5V14l-3-3 4-3 2 3h2',
  // Someone sitting cross-legged
  yoga:
    'M10 4.2a2 2 0 1 0 4 0a2 2 0 1 0-4 0ZM4 15.8l3.6-1.2 1.2-3.2C9.3 9.9 10.3 9 12 9s2.7.9 3.2 2.4l1.2 3.2 3.6 1.2M4.3 19.3c0-1.5 3.7-2.5 7.7-2.5s7.7 1 7.7 2.5c0 1.3-1.6 1.7-3.2 1.3L12 19.6l-4.5 1c-1.6.4-3.2 0-3.2-1.3Z',
  // A plus, for an activity not on the list yet
  other:
    'M5 12h14M12 5v14',
}

// The ones to choose from for an activity of your own
export const OWN_ICONS: Record<ActivityIcon, string> = {
  ball: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0ZM5.7 5.6c3.7 3.2 3.7 9.6 0 12.8M18.3 5.6c-3.7 3.2-3.7 9.6 0 12.8',
  racket: 'M19.03 4.97a5.4 6.4 45 0 1-9.06 9.06a5.4 6.4 45 0 1 9.06-9.06ZM19.03 4.97 3.5 20.5M10.7 5.7l7.6 7.6',
  person: 'M10.5 4.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM5 9.3l7 1.7 7-1.7M12 11v4M8.5 21l3.5-6 3.5 6',
  water: 'M2 6.5c.6.5 1.2 1 2.5 1C7 7.5 7 5.5 9.5 5.5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12.5c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18.5c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1',
  timer: 'M4 14a8 8 0 1 0 16 0a8 8 0 1 0-16 0ZM12 14l3-3M10 2h4',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z',
}

// The same six in clay, for the chest your own activities are kept in
export const ownPicture = (icon: ActivityIcon) => pictureUrl(`own-${icon}`, false)

// "I trained today", with no details: a tick in a circle
export const TRAINED_ICON = 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0ZM8.3 12.3l2.6 2.6 4.9-5.2'

// The picture for a session of another sport: one of your own activities has the icon you gave it
export function activityIcon(sport: Sport, own: { icon: ActivityIcon } | null | undefined) {
  return sport === 'other' && own ? OWN_ICONS[own.icon] : SPORT_ICONS[sport]
}
