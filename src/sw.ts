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
// once the new version takes over
const VERSION = PREFIX + hash(ENTRIES.map((entry) => `${entry.url} ${entry.revision ?? ''}`).join('\n'))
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
          await cache.put(url, response)
        }),
      )
    })(),
  )
})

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
    event.respondWith(fromCache(INDEX, request))
    return
  }
  const key = url.origin + url.pathname
  if (KEPT.has(key)) event.respondWith(fromCache(key, request))
})

// The kept copy, or the network if it's missing (storage cleared by the phone, say)
async function fromCache(key: string, request: Request) {
  const cache = await caches.open(VERSION)
  return (await cache.match(key)) ?? fetch(request)
}
