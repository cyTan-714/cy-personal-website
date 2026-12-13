import { useSyncExternalStore } from 'react'
import { isOnline, subscribeOnline } from '../lib/online'

// True while the device has a connection. Re-renders when it goes or comes back.
export function useOnline() {
  // The last argument is for rendering on a server, where there's no navigator: online
  return useSyncExternalStore(subscribeOnline, isOnline, () => true)
}
