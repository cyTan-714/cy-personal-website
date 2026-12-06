import { useMemo, useSyncExternalStore } from 'react'
import { parsePending, pendingSnapshot, subscribePending } from '../lib/pendingSession'

// The session in progress on this device, kept up to date: it changes the moment a session is
// started, changed, saved or discarded, in this tab or another. useSyncExternalStore is React's way
// to read something that lives outside React (here localStorage) and draw again when it changes.
export function usePendingSession() {
  // The last argument is what to use while rendering on a server, where there's no localStorage
  const saved = useSyncExternalStore(subscribePending, pendingSnapshot, () => null)
  return useMemo(() => parsePending(saved), [saved])
}
