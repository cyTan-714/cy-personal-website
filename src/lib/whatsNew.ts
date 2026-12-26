import { whatsNew as enUpdates } from '../content/en/whatsNew'
import type { Update } from '../content/types'
import { whatsNew as zhWords } from '../content/zh/whatsNew'
import { apiFetch } from './api'

// The date of the newest entry, or null when there are none
const newest = enUpdates.length > 0 ? enUpdates[0].date : null

// Closed since the site was opened. The account remembers it too, but if saving that failed (offline,
// say), it still shouldn't pop up again each time you go back to Home.
let closed = false

// Every entry in the reader's language, newest first
export function getUpdates(language: string): Update[] {
  if (language !== 'zh') return enUpdates
  return enUpdates.map((update) => {
    const words = zhWords[update.date]
    if (!words) return update
    return {
      ...update,
      title: words.title,
      intro: words.intro,
      points: update.points.map((point, index) => ({ ...point, ...words.points[index] })),
      button: { ...update.button, label: words.button },
    }
  })
}

// Whether there's news this member hasn't seen. seenOn is the date their account remembers: null is
// someone from before What's new, and undefined an older API, which can't remember it, so it stays quiet.
export function hasNews(seenOn: string | null | undefined) {
  if (closed || newest === null || seenOn === undefined) return false
  return seenOn === null || seenOn < newest // dates like "2026-12-23" sort as text
}

// Any way of closing it counts as seen, on all your devices
export function markNewsSeen() {
  closed = true
  if (newest === null) return
  // If it can't be saved, it only shows once more another day
  apiFetch<void>('/api/dashboard/whats-new/seen', { method: 'POST', body: { date: newest } }).catch(() => {})
}
