// "Your sessions just changed": sent when a session is saved or taken back without leaving the page,
// such as "I trained today" in a place's start sheet over Home. Pages that show sessions load theirs again
// (useRefreshOnReturn). Like firing an event in Laravel, with those pages as its listeners.
export const SESSIONS_CHANGED = 'cy-tracker-sessions-changed'

export function sessionsChanged() {
  window.dispatchEvent(new Event(SESSIONS_CHANGED))
}
