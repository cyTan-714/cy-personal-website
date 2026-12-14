import { isInstalledApp } from './installedApp'

// The app's service worker (src/sw.ts), and whether a new version of the app is waiting for the member's
// Refresh. Like Laravel's "php artisan down" in reverse: the new version is ready, and it takes over when
// the member says so, never in the middle of what they're doing.

let registration: ServiceWorkerRegistration | null = null
let waiting: ServiceWorker | null = null
let lastCheck = 0
const listeners = new Set<() => void>()

// Checks for a new version at most once a minute
const CHECK_EVERY_MS = 60_000

function setWaiting(worker: ServiceWorker | null) {
  waiting = worker
  listeners.forEach((listener) => listener())
}

// For useSyncExternalStore in UpdateBar
export function subscribeUpdate(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function updateReady() {
  return waiting !== null
}

// Where a notification tapped while the app is open should go (src/sw.ts sends the page here).
// useNotificationTaps sets it, so the move is a normal in-app one.
let openPage: ((url: string) => void) | null = null

export function onNotificationTap(handler: (url: string) => void) {
  openPage = handler
  return () => {
    if (openPage === handler) openPage = null
  }
}

// main.tsx calls this once. Only the installed app gets a service worker, so the website in a browser
// tab works as before (and visitors don't download the whole tracker in the background). A browser tab
// the worker already looks after (Android shares it between Chrome and the app) also watches for new
// versions, so it never stays on an old one.
export function registerAppWorker() {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return

  // A tapped notification: only a page of this site, never an address from elsewhere
  navigator.serviceWorker.addEventListener('message', (event) => {
    const data = event.data as { type?: string; url?: unknown } | null
    if (data?.type !== 'OPEN' || typeof data.url !== 'string') return
    if (!data.url.startsWith('/') || data.url.startsWith('//')) return
    if (openPage) openPage(data.url)
    else window.location.assign(data.url)
  })

  if (!isInstalledApp() && !navigator.serviceWorker.controller) return

  // After the page has loaded, so the first open isn't slowed by the downloads
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((found) => {
        registration = found
        lastCheck = Date.now()
        // A version that finished installing while the app was closed
        if (found.waiting && navigator.serviceWorker.controller) setWaiting(found.waiting)
        found.addEventListener('updatefound', () => {
          const worker = found.installing
          worker?.addEventListener('statechange', () => {
            // The very first install has no controller yet: nothing to update, the app just works offline now
            if (worker.state === 'installed' && navigator.serviceWorker.controller) setWaiting(worker)
          })
        })
      })
      .catch(() => {
        // No worker (private mode, storage full): the app still works, online only
      })
  })

  // Coming back to the app, or back online: a good moment to look for a new version
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate()
  })
  window.addEventListener('online', checkForUpdate)
}

function checkForUpdate() {
  if (!registration || Date.now() - lastCheck < CHECK_EVERY_MS) return
  lastCheck = Date.now()
  registration.update().catch(() => {
    // Offline or the site can't be reached: the next return tries again
  })
}

// Refresh on the bar: the waiting version takes over, then the page reloads once into it
export function applyUpdate() {
  const worker = waiting
  if (!worker) return
  let reloading = false
  const reload = () => {
    if (reloading) return
    reloading = true
    window.location.reload()
  }
  navigator.serviceWorker.addEventListener('controllerchange', reload)
  worker.postMessage({ type: 'SKIP_WAITING' })
  // If the browser never says it switched (the worker was replaced meanwhile), reload anyway
  window.setTimeout(reload, 4000)
}
