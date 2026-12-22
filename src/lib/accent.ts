import type { User } from '../auth/authContext'
import { apiFetch } from './api'
import { setThemeColor } from './themeColor'

// The member's accent colour (Part 92). It's saved on their account (PUT /api/auth/accent-colour, Part
// 91 of the API) and put on <html> as data-accent, where index.css swaps the accent shades for that
// colour's. This device also remembers it, so index.html's script can put it on before the page is
// drawn and a violet member never sees a flash of peach while /me is on its way.
export const ACCENT_COLOURS = ['peach', 'green', 'blue', 'violet', 'pink', 'coral'] as const

export type AccentColour = (typeof ACCENT_COLOURS)[number]

// The site's own colour, CY's World's orange (Part 123), which also brings the peach sky and the indigo
// night to the tracker. It took the place of the old orange, so an account that still has that is peach.
export const DEFAULT_ACCENT: AccentColour = 'peach'

const KEY = 'accent'

export function isAccentColour(value: unknown): value is AccentColour {
  return (ACCENT_COLOURS as readonly unknown[]).includes(value)
}

// Colours the site with this accent and remembers it on this device. Anything the site doesn't know
// (the old orange, or nothing) is peach. Peach is index.css's own colour, so it has no data-accent.
export function applyAccent(colour: string | null | undefined) {
  const accent = isAccentColour(colour) ? colour : DEFAULT_ACCENT
  const root = document.documentElement
  if (accent === DEFAULT_ACCENT) delete root.dataset.accent
  else root.dataset.accent = accent
  try {
    if (accent === DEFAULT_ACCENT) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, accent)
  } catch {
    // Storage blocked: the colour still applies, it just isn't remembered before the next /me
  }
  // The phone's status bar follows the page behind it
  setThemeColor(root.classList.contains('dark'))
}

// Signed out: back to peach, so the next person on this device starts with the site's own colour
export function forgetAccent() {
  applyAccent(DEFAULT_ACCENT)
}

// Saves the colour to your account (PUT /api/auth/accent-colour). Answers like /me.
export function saveAccent(colour: AccentColour) {
  return apiFetch<User>('/api/auth/accent-colour', { method: 'PUT', body: { accentColour: colour } })
}

// Switches the colour with a short fade where the browser can (a view transition: the old page fades
// into the new one), like the colour switch in other fitness apps. Members who asked for less motion,
// and browsers without it, get the new colour at once.
export function showAccent(colour: AccentColour) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (still || !document.startViewTransition) applyAccent(colour)
  else document.startViewTransition(() => applyAccent(colour))
}
