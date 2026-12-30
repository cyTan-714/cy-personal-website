import type { TFunction } from 'i18next'
import i18n from '../i18n'
import { apiFetch } from './api'
import { islandPath } from './community'
import type { Cursor, KudosSummary, PublicSession, SessionAuthor } from './publicTracker'

// The Community feed (GET /api/feed, FeedEndpoints.cs in the API): everyone's shared sessions, newest
// first, for approved members only. Each session is worked out the way members see it, so it's always
// in full, and never shows a note or a comment.

// Someone who gave one of your sessions kudos: their display name (null shows "A member") and handle.
// Never an email.
export type KudosGiver = { name: string | null; handle: string | null; avatar?: string | null }

// A session in the feed, with who it's by. isYours marks your own, which show "You", and only your own
// carry kudosFrom: who gave them kudos, oldest first.
export type FeedItem = {
  session: PublicSession
  author: SessionAuthor
  isYours: boolean
  kudosFrom: KudosGiver[]
}

export type FeedPage = {
  sessions: FeedItem[]
  hasMore: boolean
}

// A page of the feed: the newest, or with `last`, the ones older than that session. limit asks for fewer
// (Home shows 3); the API sends 10 by default.
export function getFeed(last?: Cursor, limit?: number) {
  const query = new URLSearchParams()
  if (last) {
    query.set('before', last.startedAt)
    query.set('beforeId', String(last.id))
  }
  if (limit) query.set('limit', String(limit))
  const text = query.toString()
  return apiFetch<FeedPage>(`/api/feed${text ? `?${text}` : ''}`)
}

// The feed with one session's kudos changed, after you tap Kudos (or the API answers)
export function withKudos(items: FeedItem[], sessionId: number, kudos: KudosSummary) {
  return withChange(items, sessionId, { kudosCount: kudos.count, gaveKudos: kudos.gave })
}

// The same for anything else about it, such as how many notes it has
export function withChange(items: FeedItem[], sessionId: number, change: Partial<PublicSession>) {
  return items.map((item) => (item.session.id === sessionId ? { ...item, session: { ...item.session, ...change } } : item))
}

// Who a session on Home is by: "You", their name, or "A member" without one; and their island, if they have a handle
export function feedAuthor(t: TFunction, { author, isYours }: FeedItem) {
  return { name: isYours ? t('community.you') : (author.name ?? t('publicTracker.aMember')), page: islandPath(author) }
}

// How many names "Kudos from" spells out before it says "and 4 others"
const NAMES_SHOWN = 3

// Who gave your session kudos, as a sentence: "Kudos from Aina", "Kudos from Aina and Wei Jie", or
// "Kudos from Aina, Wei Jie, A member and 2 others". Null when no one has yet.
export function kudosFromText(t: TFunction, givers: KudosGiver[]) {
  if (givers.length === 0) return null
  const names = givers.slice(0, NAMES_SHOWN).map((giver) => giver.name ?? t('publicTracker.aMember'))
  const rest = givers.length - names.length
  if (rest > 0) names.push(t('community.others', { count: rest }))
  const list = new Intl.ListFormat(i18n.language, { style: 'long', type: 'conjunction' }).format(names)
  return t('community.kudosFrom', { names: list })
}
