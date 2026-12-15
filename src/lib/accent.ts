import type { User } from '../auth/authContext'
import { apiFetch } from './api'

// The member's accent colour (Part 92). It's saved on their account (PUT /api/auth/accent-colour, Part
// 91 of the API) and put on <html> as data-accent, where index.css swaps the accent shades for that
// colour's. This device also remembers it, so index.html's script can put it on before the page is
// drawn and a violet member never sees a flash of green while /me is on its way.
export const ACCENT_COLOURS = ['green', 'blue', 'violet', 'pink', 'coral', 'orange'] as const

export type AccentColour = (typeof ACCENT_COLOURS)[number]

export const DEFAULT_ACCENT: AccentColour = 'green'

const KEY = 'accent'

export function isAccentColour(value: unknown): value is AccentColour {
  return (ACCENT_COLOURS as readonly unknown[]).includes(value)
}

// Colours the site with this accent and remembers it on this device. Anything the site doesn't know
// (an API from before Part 91 sends nothing) is green, the colour the site has always had.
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
}

// Signed out: back to green, so the next person on this device starts with the site's own colour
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
