import { useSyncExternalStore } from 'react'

// How wide the page is, at the same widths as Tailwind's sm: (640px) and lg: (1024px). For what a class can't
// decide: which parts are on the page at all, and which pictures download.
export type Screen = 'phone' | 'tablet' | 'desk'

const TABLET = '(width >= 40rem)'
const DESK = '(width >= 64rem)'

function subscribe(callback: () => void) {
  const queries = [matchMedia(TABLET), matchMedia(DESK)]
  for (const query of queries) query.addEventListener('change', callback)
  return () => {
    for (const query of queries) query.removeEventListener('change', callback)
  }
}

const read = (): Screen => (matchMedia(DESK).matches ? 'desk' : matchMedia(TABLET).matches ? 'tablet' : 'phone')

export function useScreen() {
  return useSyncExternalStore(subscribe, read, () => 'desk')
}
