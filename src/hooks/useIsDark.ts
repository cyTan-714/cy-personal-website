import { useSyncExternalStore } from 'react'

// Whether the site is in dark mode right now: the "dark" class on <html>, which the theme switch
// toggles. Follows the switch while the page is open, for things that can't use Tailwind's dark:
// classes, like a map that's drawn on a canvas.
function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

const isDark = () => document.documentElement.classList.contains('dark')

export function useIsDark() {
  return useSyncExternalStore(subscribe, isDark, () => false)
}
