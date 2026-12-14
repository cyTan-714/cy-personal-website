// The service worker: a small script the browser keeps between the installed app and the network, a bit
// like middleware that runs on the phone. It keeps a copy of the app's own files (HTML, JavaScript, CSS,
// fonts, icons), so the app opens at once, even with no signal or while the free API server wakes up.
// It never touches the API: your training always comes fresh from the server, and nothing of yours is
// kept here. lib/appWorker.ts registers it, only in the installed app.
//
// vite-plugin-pwa builds this file to /sw.js and writes the list of the build's files where
// self.__WB_MANIFEST stands ("injectManifest"). No Workbox code is used, just that list.

type Entry = { url: string; revision: string | null }
declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Entry[] }

const ENTRIES = self.__WB_MANIFEST
const PREFIX = 'tracker-app-'

// One cache per build, named after its list of files: a deploy makes a new cache, and the old one goes
// once the new version takes over. KEEPING changes when the way files are kept changes (2: no
// redirects), so even a deploy with the same files gets a fresh cache then.
const KEEPING = 2
const VERSION = PREFIX + hash(`${KEEPING}\n` + ENTRIES.map((entry) => `${entry.url} ${entry.revision ?? ''}`).join('\n'))
const KEPT = new Set(ENTRIES.map((entry) => new URL(entry.url, self.location.origin).href))
const INDEX = new URL('index.html', self.location.origin).href

// A short name for a long text (djb2). Only needs to change when the list does.
function hash(text: string) {
  let value = 5381
  for (let i = 0; i < text.length; i++) value = ((value * 33) ^ text.charCodeAt(i)) >>> 0
  return value.toString(36)
}

// Installing: copy every file into this version's cache. A file with a hash in its name (revision null)
// never changes, so one already kept by the last version is reused instead of downloaded again.
// If any download fails, the install fails and the browser tries again later.
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION)
      await Promise.all(
        ENTRIES.map(async (entry) => {
          const url = new URL(entry.url, self.location.origin).href
          if (entry.revision === null) {
            const kept = await caches.match(url)
            if (kept) return cache.put(url, kept)
          }
          const response = await fetch(url, { cache: 'no-cache' })
          if (!response.ok) throw new Error(`${url}: ${response.status}`)
          await cache.put(url, await withoutRedirect(response))
        }),
      )
      // The first version of this file kept index.html as a redirect (Cloudflare answers /index.html
      // with a redirect to /), and iPhone and Chrome refuse a redirect as a page, so that app couldn't
      // open at all, online or not. Replacing a version like that can't wait for its Refresh button,
      // which it never shows, so this one takes over at once.
      if (await brokenVersionKept()) await self.skipWaiting()
    })(),
  )
})

// A copy of an answer that came through a redirect, as if it hadn't. The browser won't show a page
// from a redirected answer the service worker hands it ("Response served by service worker has
// redirections"), so nothing is kept that way.
async function withoutRedirect(response: Response) {
  if (!response.redirected) return response
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  })
}

// True when an older version kept index.html as a redirect (see install above)
async function brokenVersionKept() {
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === VERSION) continue
    const index = await (await caches.open(name)).match(INDEX)
    if (index?.redirected) return true
  }
  return false
}

// Taking over: older versions' caches go, and pages open now are looked after at once
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(PREFIX) && name !== VERSION) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})

// A new version waits until the member taps Refresh on the "New version ready" bar (UpdateBar), so the
// app never changes under someone mid-way through a page
self.addEventListener('message', (event) => {
  if ((event.data as { type?: string } | null)?.type === 'SKIP_WAITING') void self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Another site (the API, maps, analytics) or the dev server's /api: straight to the network
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  if (request.mode === 'navigate') {
    // A file like /resume.pdf goes to the network. Every page of the site is the same index.html,
    // which React Router fills in, so it comes from the cache.
    if (/\.[a-z0-9]+$/i.test(url.pathname)) return
    event.respondWith(page(request))
    return
  }
  const key = url.origin + url.pathname
  if (KEPT.has(key)) event.respondWith(fromCache(key, request))
})

// The kept index.html for any page of the site. If it's missing, or somehow a redirect, the network
// answers instead, so the app can always open while there's signal.
async function page(request: Request) {
  const cache = await caches.open(VERSION)
  const kept = await cache.match(INDEX)
  return kept && !kept.redirected ? kept : fetch(request)
}

// The kept copy, or the network if it's missing (storage cleared by the phone, say)
async function fromCache(key: string, request: Request) {
  const cache = await caches.open(VERSION)
  return (await cache.match(key)) ?? fetch(request)
}

// A notification from the API (Services/PushSender.cs): { title, body, url, tag }. It's always shown,
// even while the app is open, because iPhone stops sending to an app that receives one without
// showing it. A newer one with the same tag (more kudos on the same session) replaces the older one.
type PushMessage = { title?: string; body?: string; url?: string; tag?: string }

self.addEventListener('push', (event) => {
  let message: PushMessage
  try {
    message = (event.data?.json() ?? {}) as PushMessage
  } catch {
    message = { body: event.data?.text() }
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'Tracker', {
      body: message.body ?? '',
      tag: message.tag,
      icon: '/icon-192.png',
      // Android's status bar shows this small white shape; iPhone uses the app's icon
      badge: '/badge-96.png',
      data: { url: safeUrl(message.url) },
    }),
  )
})

// Only a page of this site, never another one, whatever a message says
function safeUrl(url: string | undefined) {
  if (!url) return '/dashboard'
  const target = new URL(url, self.location.origin)
  return target.origin === self.location.origin ? target.pathname + target.search : '/dashboard'
}

// Marks a page the app was started at by a notification, so lib/installedApp.ts keeps it instead of Home
const FROM_NOTIFICATION = 'from=notification'

// Tapping a notification opens its page: in the app if it's open (lib/appWorker.ts moves it there, like a
// tap on a link), or by starting the app at that page
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data as { url?: string } | null)?.url ?? '/dashboard'
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const client = open.find((each) => new URL(each.url).origin === self.location.origin)
      if (client) {
        await client.focus().catch(() => client)
        client.postMessage({ type: 'OPEN', url })
        return
      }
      // FROM_NOTIFICATION keeps lib/installedApp.ts from sending a fresh start to Home
      await self.clients.openWindow(`${url}${url.includes('?') ? '&' : '?'}${FROM_NOTIFICATION}`)
    })(),
  )
})
