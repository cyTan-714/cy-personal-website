import { createContext, useContext } from 'react'

// What GET /api/auth/me sends back. isOwner is true for the site's owner (you), the only account
// that can open the visitor stats. approved is false while a new account waits for the owner to let it
// in; an older API leaves it out, which counts as approved (see isApproved).
export type User = {
  email: string
  displayName: string | null
  isOwner: boolean
  approved?: boolean
  // Your page's address (/u/handle), or null when you haven't chosen one. Missing from an older API.
  handle?: string | null
  // Your picture, a key from lib/avatars like "kettlebell-sky", or null for your initials. Missing from
  // an older API.
  avatar?: string | null
  // The photo you uploaded ("photo-<code>"), even while your picture is an icon, so you can go back to
  // it; null when you have none. Missing from an older API.
  photo?: string | null
  // The site's language for this account, "en" or "zh": the emails come in it. Missing from an API from
  // before Part 75.
  language?: string
  // The accent colour you picked for the tracker, one of lib/accent's ACCENT_COLOURS. Missing from an
  // API from before Part 91, which counts as green.
  accentColour?: string
}

// Whether this account is let in. Only an explicit false keeps it out, so the site keeps working with
// an API from before approval existed.
export function isApproved(user: User) {
  return user.approved !== false
}

// Where sign-in stands. 'checking' while the site waits for the API's answer. 'offline' when this
// browser signed in before but the device had no connection to ask: you aren't signed out, the site
// just can't tell yet, so member pages say you're offline instead of sending you to sign in (Part 80).
export type AuthState =
  | { status: 'checking' }
  | { status: 'offline' }
  | { status: 'signedIn'; user: User }
  | { status: 'signedOut' }

export type AuthContextValue = {
  auth: AuthState
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  // Asks the API again who is signed in, for "Check again" on the waiting screen
  refreshUser: () => Promise<void>
  // Puts an answer that's shaped like /me in place, after a change saved elsewhere (the accent colour)
  updateUser: (user: User) => void
}

// A context shares one value with every component inside its provider, without
// passing props down through each level, a bit like View::share() in Laravel.
// AuthProvider fills it in.
export const AuthContext = createContext<AuthContextValue | null>(null)

// Any component can call useAuth() to read the sign-in state, like auth()->user()
// in a Blade view, and to call signIn or signOut
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return value
}
