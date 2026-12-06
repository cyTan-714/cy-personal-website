import { lazy, type ComponentType } from 'react'

// Set for the moment between a failed download and the reload it starts, so a page that still
// won't load after reloading shows the error instead of reloading over and over
const RELOADED = 'cy-page-reloaded'

function reloadedAlready() {
  try {
    return sessionStorage.getItem(RELOADED) === '1'
  } catch {
    return true // storage switched off: never reload by ourselves, so there's no loop
  }
}

function markReloaded(value: boolean) {
  try {
    if (value) sessionStorage.setItem(RELOADED, '1')
    else sessionStorage.removeItem(RELOADED)
  } catch {
    // Storage switched off: nothing to remember
  }
}

// A page that downloads the first time it's opened, like React's lazy(), with one guard. Each build
// gives these downloads new names, so a tab left open from before a deploy may ask for a file that's
// gone (the site then answers with its HTML page, which isn't JavaScript). When that happens online,
// the page reloads once to fetch the new names. Offline, or if a reload didn't help, the error goes to
// PageErrorBoundary, which says so. `load` imports a group file and picks the page from it.
export function lazyPage<Props extends object>(load: () => Promise<ComponentType<Props>>) {
  return lazy(async () => {
    try {
      const page = await load()
      markReloaded(false)
      return { default: page }
    } catch (error) {
      if (navigator.onLine && !reloadedAlready()) {
        markReloaded(true)
        window.location.reload()
        return new Promise<never>(() => {}) // the page is going away; keep showing "Loading…" until it does
      }
      throw error
    }
  })
}

// For PageErrorBoundary's Try again: a fresh reload may try again by itself
export function allowReload() {
  markReloaded(false)
}
