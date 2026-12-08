import { API_URL } from './api'

// Members' pictures: one of these icons on one of these colours, or your initials on a colour, or a
// photo the member uploaded (key "photo-<code>", shown from /api/avatars/<code>). The API
// saves the choice as a key like "kettlebell-sky" (its Data/Avatars.cs has the same two lists) and the
// site draws it, so nothing is uploaded. Add to both lists together, and never rename or remove a key
// that's in use: a key the site doesn't know shows initials instead.

// The icons, drawn on a 24 by 24 grid with round lines like the rest of the site's icons. Each is one
// path, so a picture is a single <path>.
export const AVATAR_ICONS = [
  { id: 'dumbbell', path: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12' },
  { id: 'kettlebell', path: 'M9 10V7a3 3 0 0 1 6 0v3M6 15a6 6 0 1 0 12 0a6 6 0 1 0 -12 0' },
  { id: 'hold', path: 'M7 8c2-4 8-5 11-2s2 9-2 11-9 1-10-3 0-4 1-6zM10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0' },
  { id: 'mountain', path: 'm2 20 7-12 4 6 2.5-3.5L22 20z' },
  { id: 'runner', path: 'M13 4.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M7 21l3-6 3 2v4M5 12l3-3 4 1 3 3h3' },
  { id: 'bike', path: 'M2 16a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M14 16a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M6 16l3-7h6l3 7M9 9l3 7M8 6h3' },
  {
    id: 'swim',
    path: 'M2 16c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 20.5c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M9 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
  },
  { id: 'heart', path: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z' },
  { id: 'flame', path: 'M12 22a6 6 0 0 0 6-6c0-4-3-6.5-4-11-2 2-3.5 4.5-3.5 7-1-.8-1.8-2-2-3-2 2-2.5 4.5-2.5 7a6 6 0 0 0 6 6z' },
  { id: 'bolt', path: 'M13 2 4 14h7l-1 8 9-12h-7z' },
  { id: 'trophy', path: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8' },
  { id: 'timer', path: 'M4 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M12 9v4l2 2M10 2h4' },
] as const

// The colours: the circle's background and the icon or letters on it, in light and dark. Emerald is
// the accent green, exactly the initials circle from before avatars, so no choice looks as it always
// did. swatch is the dot in the colour picker. Whole class names, so Tailwind finds them.
export const AVATAR_COLOURS = [
  {
    id: 'emerald',
    circle: 'bg-accent-50 text-accent-800 dark:bg-accent-400/10 dark:text-accent-300',
    swatch: 'bg-accent-600 dark:bg-accent-400',
  },
  { id: 'sky', circle: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300', swatch: 'bg-sky-600 dark:bg-sky-400' },
  {
    id: 'violet',
    circle: 'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-300',
    swatch: 'bg-violet-600 dark:bg-violet-400',
  },
  { id: 'rose', circle: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300', swatch: 'bg-rose-600 dark:bg-rose-400' },
  {
    id: 'amber',
    circle: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300',
    swatch: 'bg-amber-500 dark:bg-amber-400',
  },
  {
    id: 'slate',
    circle: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    swatch: 'bg-slate-500 dark:bg-slate-400',
  },
] as const

export type AvatarIconId = (typeof AVATAR_ICONS)[number]['id']
export type AvatarColourId = (typeof AVATAR_COLOURS)[number]['id']

// A picture as the site works with it: an icon, or 'initials', and a colour; or 'photo' with the
// photo's code (the colour then only matters if the photo can't be shown)
export type AvatarChoice = { icon: AvatarIconId | 'initials' | 'photo'; colour: AvatarColourId; photo?: string }

const PHOTO_PREFIX = 'photo-'

// No choice: your initials on the accent green, as everyone had before avatars
export const DEFAULT_AVATAR: AvatarChoice = { icon: 'initials', colour: 'emerald' }

// The API's key for a choice, or null for the default (the API saves "initials-emerald" as null too).
// A photo is "photo-<code>"; to choose it, PUT /api/auth/avatar takes just "photo" (keyToSend).
export function avatarKey(choice: AvatarChoice) {
  if (choice.icon === 'photo') return choice.photo ? `${PHOTO_PREFIX}${choice.photo}` : null
  if (choice.icon === 'initials' && choice.colour === 'emerald') return null
  return `${choice.icon}-${choice.colour}`
}

// A key from the API as a choice. null, or a key this site doesn't know (say, one added to the API
// before the site), gives the default rather than a broken picture.
export function parseAvatar(key: string | null | undefined): AvatarChoice {
  const photo = photoCode(key)
  if (photo) return { icon: 'photo', colour: 'emerald', photo }
  const dash = key?.lastIndexOf('-') ?? -1
  if (!key || dash <= 0) return DEFAULT_AVATAR
  const icon = key.slice(0, dash)
  const colour = AVATAR_COLOURS.find((c) => c.id === key.slice(dash + 1))
  const known = icon === 'initials' || AVATAR_ICONS.some((i) => i.id === icon)
  if (!colour || !known) return DEFAULT_AVATAR
  return { icon: icon as AvatarChoice['icon'], colour: colour.id }
}

// The code in a photo's key ("photo-<code>"), or null when the key isn't a photo. Only 0-9 and a-f, as
// the API makes them, so a key can never put anything else into the photo's address.
export function photoCode(key: string | null | undefined) {
  if (!key?.startsWith(PHOTO_PREFIX)) return null
  const code = key.slice(PHOTO_PREFIX.length)
  return /^[0-9a-f]{20}$/.test(code) ? code : null
}

// Where a photo is shown from. It never changes (a new upload gets a new code), so browsers keep it.
export function photoUrl(code: string) {
  return `${API_URL}/api/avatars/${code}`
}

// What to send to PUT /api/auth/avatar for a choice: "photo" picks the photo you uploaded
export function keyToSend(choice: AvatarChoice) {
  return choice.icon === 'photo' ? 'photo' : avatarKey(choice)
}

export function iconPath(icon: AvatarChoice['icon']) {
  return AVATAR_ICONS.find((i) => i.id === icon)?.path ?? null
}

export function colourClasses(colour: AvatarColourId) {
  return AVATAR_COLOURS.find((c) => c.id === colour) ?? AVATAR_COLOURS[0]
}

export function sameAvatar(a: AvatarChoice, b: AvatarChoice) {
  if (a.icon === 'photo' || b.icon === 'photo') return a.icon === b.icon && a.photo === b.photo
  return a.icon === b.icon && a.colour === b.colour
}
