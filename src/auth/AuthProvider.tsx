import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import i18n from '../i18n'
import { ApiError, apiFetch } from '../lib/api'
import { AuthContext, type AuthState, type User } from './authContext'

// This browser remembers that it signed in before, so the site only asks the API
// "who is signed in?" when it's worth asking. Visitors never wake the free server.
const HINT_KEY = 'signedIn'

function hasHint() {
  try {
    return localStorage.getItem(HINT_KEY) === '1'
  } catch {
    return false // storage blocked, for example in some private windows
  }
}

function saveHint(signedIn: boolean) {
  try {
    if (signedIn) {
      localStorage.setItem(HINT_KEY, '1')
    } else {
      localStorage.removeItem(HINT_KEY)
    }
  } catch {
    // Storage blocked: the site still works, it just can't remember
  }
}

// Asks the API who is signed in, like Auth::user() in Laravel: the user, or null
// when nobody is (the API answers 401). Other failures, like no reply, are thrown.
async function fetchCurrentUser(): Promise<User | null> {
  try {
    const user = await apiFetch<User>('/api/auth/me')
    saveHint(true)
    return user
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      saveHint(false)
      return null
    }
    throw error
  }
}

function toAuthState(user: User | null): AuthState {
  return user ? { status: 'signedIn', user } : { status: 'signedOut' }
}

type Props = {
  children: ReactNode
}

// Holds the sign-in state for the whole site and shares it through AuthContext
export default function AuthProvider({ children }: Props) {
  // Start as 'checking' only if this browser signed in before
  const [auth, setAuth] = useState<AuthState>(() => (hasHint() ? { status: 'checking' } : { status: 'signedOut' }))

  // When the site opens, ask the API, but only if this browser signed in before
  useEffect(() => {
    if (!hasHint()) {
      return
    }
    fetchCurrentUser()
      .then((user) => setAuth(toAuthState(user)))
      // No reply: show the site signed out for now. The hint stays, so the next visit asks again.
      .catch(() => setAuth({ status: 'signedOut' }))
  }, [])

  // useCallback keeps the same function between renders (see useMemo below)
  const signIn = useCallback(async (email: string, password: string) => {
    // A right password gets the login cookie back, and the browser keeps it
    await apiFetch('/api/auth/login', { method: 'POST', body: { email, password } })
    const user = await fetchCurrentUser()
    setAuth(toAuthState(user))
    if (!user) {
      // The password was right, but the browser didn't send the cookie back.
      // That happens on preview links, which aren't on the same site as the API.
      throw new Error(i18n.t('auth.cookieBlocked'))
    }
  }, [])

  const signOut = useCallback(async () => {
    // Throws if the API can't be reached, so you're never told you're signed out when you aren't
    await apiFetch('/api/auth/logout', { method: 'POST' })
    saveHint(false)
    // A full page load, like redirect('/') after Auth::logout() in Laravel. The site
    // starts again signed out, and anything private kept in memory is gone.
    window.location.assign('/')
  }, [])

  // Asks again, for an account waiting for approval. Once approved, the API's answer also renews
  // the login cookie, so the tracker opens straight away. Throws if the API can't be reached.
  const refreshUser = useCallback(async () => {
    const user = await fetchCurrentUser()
    setAuth(toAuthState(user))
  }, [])

  // useMemo keeps the same object between renders unless something in it changed,
  // so the components that use it don't re-render for nothing
  const value = useMemo(() => ({ auth, signIn, signOut, refreshUser }), [auth, signIn, signOut, refreshUser])

  // In React 19 a context can be used directly as its own provider
  return <AuthContext value={value}>{children}</AuthContext>
}
