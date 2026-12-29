import { apiFetch } from './api'

// The weekly coach's note (Parts 108-110): a few sentences an AI model writes about your last finished
// week, with one suggestion, from your numbers only (CoachNoteEndpoints.cs in the API). Members turn it on
// themselves; until they choose, Home offers it.

// What Home shows: notAsked offers the note; ready shows it; restWeek says something kind (nothing was
// logged, so the model wasn't asked); off and unavailable show nothing.
export type CoachNoteStatus = 'notAsked' | 'off' | 'ready' | 'restWeek' | 'unavailable'

export type CoachNote = {
  status: CoachNoteStatus
  weekStart: string // last week's Monday, like "2026-12-07"
  weekEnd: string // its Sunday
  note: string | null
  tip: string | null
  language: string | null // the language it's in, "en" or "zh": the one asked for, unless it couldn't be translated
  rewritesLeft: number // the owner's "Write it again" left today; 0 for everyone else
}

// The note for last week, in the site's language. The first time in a week it's written then, which takes
// a few seconds, and so does the first time you ask for it in the other language (Part 155 in the API
// translates it once and keeps both).
export const getCoachNote = (language: string) => apiFetch<CoachNote>(`/api/coach-note?language=${language}`)

// Turn it on or off (off deletes your saved notes). Either answer stops Home offering it.
export const saveCoachNote = (on: boolean) => apiFetch<{ on: boolean }>('/api/settings/coach-note', { method: 'PUT', body: { on } })

// The owner only: write last week's note again (3 times a day)
export const rewriteCoachNote = (language: string) => apiFetch<CoachNote>(`/api/coach-note/rewrite?language=${language}`, { method: 'POST' })

// Whether this browser has popped up the offer, or a week's note, already. Kept on this browser only,
// like the tour (lib/tour.ts). If localStorage can't be read, say yes: better a sparkle to tap than a
// pop-up on every visit.
const OFFER_KEY = 'cy-coach-offer-seen'
const NOTE_KEY = 'cy-coach-note-seen' // holds the weekStart of the last note that popped up

function read(key: string): string | null | undefined {
  try {
    return localStorage.getItem(key)
  } catch {
    return undefined
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Nowhere to keep it: it may pop up again next visit, which is harmless
  }
}

export const coachOfferSeen = () => read(OFFER_KEY) !== null
export const markCoachOfferSeen = () => write(OFFER_KEY, new Date().toISOString())
export function coachNoteSeen(weekStart: string) {
  const seen = read(NOTE_KEY)
  return seen === undefined || seen === weekStart
}
export const markCoachNoteSeen = (weekStart: string) => write(NOTE_KEY, weekStart)
