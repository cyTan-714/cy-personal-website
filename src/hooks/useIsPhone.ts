import { useSyncExternalStore } from 'react'

// Whether the page is as narrow as a phone's: below 640px, where Tailwind's sm: starts. For things that a
// class can't leave out, like downloading a picture only phones show.
const NARROW = '(width < 40rem)'

function subscribe(callback: () => void) {
  const query = matchMedia(NARROW)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

export function useIsPhone() {
  return useSyncExternalStore(subscribe, () => matchMedia(NARROW).matches, () => false)
}
