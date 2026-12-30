import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getSharedSessions, sameKind, type IslandPlace, type Kind } from '../../lib/community'
import type { KudosSummary, PublicFeed, PublicSession } from '../../lib/publicTracker'
import { kindName } from '../../lib/tracker'
import TypeGlyph from '../tracker/TypeGlyph'
import NoticeCard from './NoticeCard'

type Props = {
  handle: string
  isYours: boolean
  places: IslandPlace[]
  total: number
  kind: Kind | null // null shows them all
  attempt: number // goes up when the page loads again
  current: (session: PublicSession) => PublicSession // with the kudos and notes since it was loaded
  isNew: (session: PublicSession) => boolean
  onKind: (kind: Kind | null) => void
  onOpen: (session: PublicSession) => void
  onKudos: (sessionId: number, kudos: KudosSummary) => void
}

type Shown = PublicFeed & { kind: Kind | null }

// Everything a member shares, newest first, all of it or one kind, with the older ones a tap away. "Only me" sessions
// aren't in it, and nothing here tells you there are any: the API never sends them.
export default function SharedSessions({ handle, isYours, places, total, kind, attempt, current, isNew, onKind, onOpen, onKudos }: Props) {
  const { t } = useTranslation()
  const [shown, setShown] = useState<Shown | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [again, setAgain] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    let cancelled = false
    getSharedSessions(handle, kind)
      .then((page) => {
        if (cancelled) return
        setShown({ ...page, kind })
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [handle, kind, attempt, again])

  // The last kind's cards go as soon as you choose another
  const list = shown && sameKind(shown.kind, kind) ? shown : null

  async function loadOlder() {
    const last = list?.sessions.at(-1)
    if (!list || !last) return
    setLoadingMore(true)
    setError(null)
    try {
      const page = await getSharedSessions(handle, kind, last)
      setShown((now) => (now && sameKind(now.kind, list.kind) ? { ...page, kind: now.kind, sessions: [...now.sessions, ...page.sessions] } : now))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMore(false)
    }
  }

  function choose(next: Kind | null) {
    setError(null)
    onKind(next)
  }

  return (
    <>
      {places.length > 1 && (
        <div role="group" aria-label={t('tracker.sessions.show')} className="visit-kinds">
          <button type="button" aria-pressed={kind === null} onClick={() => choose(null)} className="clay-button">
            {t('tracker.sessions.filter.all')} <small>{total}</small>
          </button>
          {places.map((place) => (
            <button
              key={`${place.type}-${place.sport}`}
              type="button"
              aria-pressed={sameKind(kind, place)}
              onClick={() => choose({ type: place.type, sport: place.sport })}
              className="clay-button"
            >
              <TypeGlyph type={place.type} sport={place.sport} ownActivity={null} size={17} />
              {kindName(place)} <small>{place.sessions}</small>
            </button>
          ))}
        </div>
      )}
      {!list && !error && (
        <p aria-live="polite" className="scene-note">
          {t('community.loadingShared')}
        </p>
      )}
      {list && (
        <ul>
          {list.sessions.map((session) => (
            <NoticeCard key={session.id} session={current(session)} isYours={isYours} isNew={isNew(session)} onOpen={() => onOpen(session)} onKudos={onKudos} />
          ))}
        </ul>
      )}
      {error && (
        <div className="scene-note">
          <p role="alert" className="scene-problem">
            {error}
          </p>
          {!list && (
            <button
              type="button"
              onClick={() => {
                setError(null)
                setAgain((count) => count + 1)
              }}
              className="clay-button mt-2"
            >
              {t('tracker.dashboard.tryAgain')}
            </button>
          )}
        </div>
      )}
      {list?.hasMore && (
        <button type="button" disabled={loadingMore} onClick={loadOlder} className="clay-button">
          {loadingMore ? t('publicTracker.loadingOlder') : t('community.older')}
        </button>
      )}
    </>
  )
}
