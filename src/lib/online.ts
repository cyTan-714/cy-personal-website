// Whether the device has a connection, from the browser's online and offline events. For
// useSyncExternalStore (hooks/useOnline). The browser can only tell when there's no network at all: a
// weak signal still counts as online, and then requests fail or the server seems asleep instead.
export function subscribeOnline(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

export function isOnline() {
  return navigator.onLine
}
