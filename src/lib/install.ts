// Installing the tracker as an app (Part 60): which phone this is, the "Before you install" lists for
// each, and Chrome's own install prompt on Android, held back until a member asks for it on More.

export type PhonePlatform = 'ios' | 'android'

// iPhone, Android, or null for a computer (no install row there)
export function phonePlatform(): PhonePlatform | null {
  if (typeof navigator === 'undefined') return null
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios'
  // iPadOS asks for desktop sites and says it's a Mac, but a Mac has no touch screen
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return 'ios'
  if (/Android/.test(ua)) return 'android'
  return null
}

// One line of "Before you install": a key under install.limits in en.json, and whether it's good news
type LimitKey =
  | 'signInOnce'
  | 'linksSafari'
  | 'notificationsIos'
  | 'notificationsAndroid'
  | 'offline'
  | 'noBack'
  | 'iosExtras'
  | 'removeIcon'
  | 'upToDateIos'
  | 'staySignedIn'
  | 'linksBrowser'
  | 'androidExtras'
  | 'upToDateAndroid'
export type Limit = { key: LimitKey; good: boolean }

// What the app can and can't do. Keep these true: change them whenever the app gains or loses something.
export const limits: Record<PhonePlatform, Limit[]> = {
  ios: [
    { key: 'signInOnce', good: false },
    { key: 'linksSafari', good: false },
    { key: 'notificationsIos', good: true },
    { key: 'offline', good: false },
    { key: 'noBack', good: false },
    { key: 'iosExtras', good: false },
    { key: 'removeIcon', good: false },
    { key: 'upToDateIos', good: true },
  ],
  android: [
    { key: 'staySignedIn', good: true },
    { key: 'linksBrowser', good: false },
    { key: 'notificationsAndroid', good: true },
    { key: 'offline', good: false },
    { key: 'androidExtras', good: false },
    { key: 'upToDateAndroid', good: true },
  ],
}

// Chrome on Android offers to install a site that has a manifest, with a bar of its own. main.tsx calls
// holdInstallPrompt() before the app starts, which keeps that offer back (so visitors and members waiting
// for approval never see it) and saves it for the Install button in the sheet on More.
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let held: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((listener) => listener())

export function holdInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    held = event as InstallPromptEvent
    changed()
  })
  window.addEventListener('appinstalled', () => {
    held = null
    changed()
  })
}

// For useSyncExternalStore: whether Chrome has an install offer waiting, and a way to hear when that changes
export const canPromptInstall = () => held !== null
export function onInstallPromptChange(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Shows Chrome's install question. True when the member said Install. An offer works once, so it's used up.
export async function promptInstall(): Promise<boolean> {
  const event = held
  if (!event) return false
  held = null
  changed()
  await event.prompt()
  const choice = await event.userChoice
  return choice.outcome === 'accepted'
}
