import { useCallback, useSyncExternalStore } from 'react'

// Whether a CSS media query fits the page right now, for what a class can't decide (useScreen has the usual widths)
export function useMedia(query: string) {
  const subscribe = useCallback(
    (callback: () => void) => {
      const media = matchMedia(query)
      media.addEventListener('change', callback)
      return () => media.removeEventListener('change', callback)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false)
}
