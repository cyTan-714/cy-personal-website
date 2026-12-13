import type { User } from '../auth/authContext'
import i18n from '../i18n'
import { ApiError, apiFetch } from './api'

// The API's limit on the "How do you know me?" box
export const HOW_YOU_KNOW_ME_MAX = 500

// The API's limit on a display name. It also turns away any name with an @, so nobody shows their
// email by mistake: a member's email is never shown to anyone but the owner (see CLAUDE.md).
export const DISPLAY_NAME_MAX = 40

// A handle's rules, the same as the API's Data/Handles.cs: 3 to 20 letters, numbers and _, in lower
// case. The API also turns away site words (as taken) and the start of your own email.
export const HANDLE_MIN = 3
export const HANDLE_MAX = 20

// What's wrong with a handle by the rules the site can check by itself, as a locales key, or null
export function handleProblem(handle: string) {
  if (handle.length < HANDLE_MIN || handle.length > HANDLE_MAX) return 'tracker.settings.handleLength'
  if (!/^[a-z0-9_]+$/.test(handle)) return 'tracker.settings.handleChars'
  return null
}

// Whether a handle could be yours (GET /api/auth/handle/check): the handle as the API would save it,
// whether it's free, and the API's message when it breaks one of its rules
// code and args: the error's code, to show it in the reader's language (lib/apiErrors). Missing from an
// API from before Part 75.
export type HandleCheck = { handle: string | null; available: boolean; error: string | null; code?: string | null; args?: Record<string, string> | null }

export function checkHandle(handle: string) {
  return apiFetch<HandleCheck>(`/api/auth/handle/check?handle=${encodeURIComponent(handle)}`)
}

// Chooses, changes or clears (null) your handle. The API answers like /api/auth/me, or 409 when
// someone else has it.
export function saveHandle(handle: string | null) {
  return apiFetch<User>('/api/auth/handle', { method: 'PUT', body: { handle } })
}

// Changes or clears (null) your display name. The API answers like /api/auth/me.
export function saveDisplayName(displayName: string | null) {
  return apiFetch<User>('/api/auth/display-name', { method: 'PUT', body: { displayName } })
}

// Chooses your picture, a key from lib/avatars like "kettlebell-sky", or null for your initials on
// green. The API answers like /api/auth/me.
export function saveAvatar(avatar: string | null) {
  return apiFetch<User>('/api/auth/avatar', { method: 'PUT', body: { avatar } })
}

// Uploads a photo (already cut to a small square by lib/photoCrop) and makes it your picture. The API
// answers like /api/auth/me.
export function uploadPhoto(photo: Blob) {
  return apiFetch<User>('/api/auth/avatar/photo', { method: 'PUT', file: photo })
}

// Removes your photo; if it was your picture, you're back to initials. Answers like /api/auth/me.
export function removePhoto() {
  return apiFetch<User>('/api/auth/avatar/photo', { method: 'DELETE' })
}

// One account on the owner's Members page (GET /api/members)
export type Member = {
  id: string
  email: string
  displayName: string | null
  howYouKnowMe: string | null
  createdAt: string
  approvedAt: string | null
  isOwner: boolean
  avatar?: string | null // their picture's key; missing from an older API
}

export type MembersList = {
  waiting: Member[]
  approved: Member[]
}

// Signing in with the right password but an email that isn't confirmed yet: the API answers 403 with
// "code": "emailNotConfirmed", so the page can offer to send the link again
export function isEmailNotConfirmed(error: unknown) {
  return error instanceof ApiError && error.status === 403 && error.problem?.code === 'emailNotConfirmed'
}

// Confirms an email from the link's user and token. Opening the page runs its effect twice in
// development (React's StrictMode), and two requests at once can trip over each other in the API, so
// the same link shares one request.
const confirming = new Map<string, Promise<void>>()
export function confirmEmail(userId: string, token: string) {
  const key = `${userId}:${token}`
  let request = confirming.get(key)
  if (!request) {
    request = apiFetch<void>('/api/auth/confirm-email', { method: 'POST', body: { userId, token } })
    // A failed request may be tried again ("Try again"), so only a success stays shared
    request.catch(() => confirming.delete(key))
    confirming.set(key, request)
  }
  return request
}

// A member's name, or the start of their email when they didn't give one
export function memberName(member: Pick<Member, 'displayName' | 'email'>) {
  return member.displayName?.trim() || member.email.split('@')[0]
}

// "7 Dec 2026" from the API's UTC time
export function formatJoinDate(isoTime: string) {
  return new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(isoTime))
}
