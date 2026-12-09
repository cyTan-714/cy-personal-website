// iPhone takes the Home Screen icon from index.html's apple-touch-icon link, not from the manifest. Tracker
// pages point it at the dumbbell icon, so the installed Tracker app gets that; the rest of the site keeps
// the CY icon for anyone who adds the website itself.
const SITE = '/apple-touch-icon.png'
const TRACKER = '/apple-touch-icon-tracker.png'

export function setTouchIcon(tracker: boolean) {
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href', tracker ? TRACKER : SITE)
}
