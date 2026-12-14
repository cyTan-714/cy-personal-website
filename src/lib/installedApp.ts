// True when the site runs as the installed app (added to the Home Screen), not in a browser tab. iPhone
// says so with navigator.standalone; other browsers match the display-mode media query, from
// manifest.webmanifest's "display": "standalone".
export function isInstalledApp(): boolean {
  if (typeof window === 'undefined') return false
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches
}

// The installed app always starts on Home. iPhone ignores the manifest's start_url and opens the page you
// added it from (More, say), so main.tsx calls this once, before the app starts: the address becomes
// /dashboard without a reload or an extra history entry. Moving around afterwards is left alone. Links from
// emails and messages open in the browser, not the app, so no link is lost this way. The one exception is
// a tapped notification (src/sw.ts adds from=notification): the app starts on its page, and the marker goes.
export function openOnHome() {
  if (!isInstalledApp()) return
  const url = new URL(window.location.href)
  if (url.searchParams.get('from') === 'notification') {
    url.searchParams.delete('from')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    return
  }
  if (url.pathname !== '/dashboard') window.history.replaceState(null, '', '/dashboard')
}
