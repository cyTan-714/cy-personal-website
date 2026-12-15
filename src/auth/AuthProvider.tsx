import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import i18n from '../i18n'
import { ApiError, apiFetch } from '../lib/api'
import { applyAccent, forgetAccent } from '../lib/accent'
import { hasChosenLanguage, isLanguage } from '../lib/language'
import { forgetThisPhone } from '../lib/push'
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

// Saves the site's language to your account, so your emails come in it (PUT /api/auth/language).
// Answers like /me. Null when it couldn't be saved: the site carries on in the language either way.
async function saveAccountLanguage(language: string): Promise<User | null> {
  try {
    return await apiFetch<User>('/api/auth/language', { method: 'PUT', body: { language } })
  } catch {
    return null
  }
}

function toAuthState(user: User | null): AuthState {
  return user ? { status: 'signedIn', user } : { status: 'signedOut' }
}

// No answer from /me. When no reply came back at all (status 0), 'offline': this device signed in
// before, nothing says it isn't any more, and it asks again once the device is back online. This
// doesn't look at navigator.onLine: an iPhone app opened in airplane mode can still say it's online for
// a moment, and then it was sent to Sign in. A reply that's an error (the API is down) shows the site
// signed out for now; the hint stays, so the next visit asks again.
function noReply(error: unknown): AuthState {
  return error instanceof ApiError && error.status === 0 ? { status: 'offline' } : { status: 'signedOut' }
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
      .catch((error: unknown) => setAuth(noReply(error)))
  }, [])

  // Opened with no connection: ask again as soon as the device is back online
  useEffect(() => {
    if (auth.status !== 'offline') return
    const askAgain = () => {
      fetchCurrentUser()
        .then((user) => setAuth(toAuthState(user)))
        .catch((error: unknown) => setAuth(noReply(error)))
    }
    window.addEventListener('online', askAgain)
    return () => window.removeEventListener('online', askAgain)
  }, [auth.status])

  // Your account's language and this device's, kept in step once you're signed in (Part 76):
  // - a language chosen on this device wins, and is saved to the account;
  // - a device that hasn't chosen takes the account's Chinese, so a new phone opens in it;
  // - otherwise the device's language (a Chinese browser, say) is saved to an English account.
  // After that, every switch (the button or Settings) is saved to the account too.
  const followedFor = useRef<string | null>(null)
  const saving = useRef<string | null>(null) // the language on its way to the API, so it's sent once
  useEffect(() => {
    if (auth.status !== 'signedIn' || !auth.user.language) return // signed out, or an API from before Part 75
    const account = auth.user.language

    const save = (language: string) => {
      if (saving.current === language) return
      saving.current = language
      void saveAccountLanguage(language).then((user) => {
        saving.current = null
        if (user) setAuth(toAuthState(user))
      })
    }

    let adopted = false
    if (followedFor.current !== auth.user.email) {
      followedFor.current = auth.user.email
      if (!hasChosenLanguage() && account !== 'en' && isLanguage(account)) {
        adopted = true
        if (i18n.language !== account) void i18n.changeLanguage(account)
      }
    }
    if (!adopted && i18n.language !== account) save(i18n.language)

    const onSwitch = (language: string) => {
      if (language !== account) save(language)
    }
    i18n.on('languageChanged', onSwitch)
    return () => i18n.off('languageChanged', onSwitch)
  }, [auth])

  // Your accent colour, from your account, on every device you sign in on (Part 92). Signed out, the
  // site goes back to green. While checking or offline it keeps what this device remembered.
  useEffect(() => {
    if (auth.status === 'signedIn') applyAccent(auth.user.accentColour)
    else if (auth.status === 'signedOut') forgetAccent()
  }, [auth])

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
    // This phone stops getting the account's notifications, told to the API while still signed in
    // (lib/push.ts). Never waits more than a few seconds.
    await forgetThisPhone()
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
  // A PUT that answers like /me (the accent colour) hands its answer here, so nothing asks /me again
  const updateUser = useCallback((user: User) => setAuth({ status: 'signedIn', user }), [])

  const value = useMemo(() => ({ auth, signIn, signOut, refreshUser, updateUser }), [auth, signIn, signOut, refreshUser, updateUser])

  // In React 19 a context can be used directly as its own provider
  return <AuthContext value={value}>{children}</AuthContext>
}
