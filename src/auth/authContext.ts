import { createContext, useContext } from 'react'

// What GET /api/auth/me sends back. isOwner is true for the site's owner (you), the only account
// that can open the visitor stats.
export type User = {
  email: string
  displayName: string | null
  isOwner: boolean
}

// Where sign-in stands. 'checking' while the site waits for the API's answer.
export type AuthState =
  | { status: 'checking' }
  | { status: 'signedIn'; user: User }
  | { status: 'signedOut' }

export type AuthContextValue = {
  auth: AuthState
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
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
