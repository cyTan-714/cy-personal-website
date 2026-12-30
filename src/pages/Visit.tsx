import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import Dialog from '../components/Dialog'
import OfflineCard from '../components/OfflineCard'
import Isle from '../components/community/Isle'
import { LeaveNote, Mailbox } from '../components/community/Mailbox'
import NoticeCard from '../components/community/NoticeCard'
import SessionNotice from '../components/community/SessionNotice'
import SharedSessions from '../components/community/SharedSessions'
import GardenPip from '../components/island/GardenPip'
import Scene from '../components/scene/Scene'
import TypeGlyph from '../components/tracker/TypeGlyph'
import { useInView } from '../hooks/useInView'
import { useIsDark } from '../hooks/useIsDark'
import { useOnline } from '../hooks/useOnline'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRefreshOnReturn } from '../hooks/useRefreshOnReturn'
import { useScreen } from '../hooks/useScreen'
import { ApiError } from '../lib/api'
import { BUILD_PATH, MAILBOX, freshSince, getIsland, markVisited, piecesOn, sameKind, signFit, type IslandPlace, type Kind, type VisitedIsland } from '../lib/community'
import { pictureUrl } from '../lib/island/map'
import { getMailbox, markNotesSeen, type Mailbox as Mail } from '../lib/notes'
import { authorPage, type KudosSummary, type PublicSession } from '../lib/publicTracker'
import { formatDay, kindName, sessionKind, sessionTitle } from '../lib/tracker'

// Going from one island straight to another (a note's name) starts afresh, so it's a new page for each
export default function Visit() {
  const { handle = '' } = useParams()
  return <VisitedPage key={handle} handle={handle} />
}

const LINES = 3 // on the little list computers show beside the island

// Visiting a member's small island in the Community (/dashboard/feed/:handle, Part 163). What they train stands on it, each
// piece with their newest shared session of that kind; the mailbox takes a note; and the board has everything they share.
// Your own is the same page, so you see just what your neighbours see.
function VisitedPage({ handle }: { handle: string }) {
  const { t } = useTranslation()
  const desk = useScreen() === 'desk'
  const night = useIsDark()
  const online = useOnline()
  const isle = useRef<HTMLElement>(null)
  const board = useRef<HTMLHeadingElement>(null)
  const { visible } = useInView(isle)
  const [visit, setVisit] = useState<VisitedIsland | null>(null)
  const [error, setError] = useState<{ missing: boolean; text: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [since] = useState(() => freshSince(handle)) // what's newer than this gets "New"; it stays so while you're here
  // Kudos and notes since the sessions were loaded, wherever on the page a session shows
  const [changes, setChanges] = useState<Record<number, Partial<PublicSession>>>({})
  const [opened, setOpened] = useState<{ session: PublicSession; write: boolean } | null>(null)
  const [kind, setKind] = useState<Kind | null>(null)
  const [showAll, setShowAll] = useState(false) // computers: the whole list, in a window
  const [boxOpen, setBoxOpen] = useState(false)
  const [mail, setMail] = useState<Mail | null>(null)
  const [mailError, setMailError] = useState<string | null>(null)

  const loadMail = useCallback(() => {
    setMailError(null)
    getMailbox()
      .then(setMail)
      .catch((err: unknown) => setMailError(err instanceof Error ? err.message : String(err)))
  }, [])

  useEffect(() => {
    let cancelled = false
    getIsland(handle)
      .then((answer) => {
        if (cancelled) return
        setVisit(answer)
        setError(null)
        if (answer.isYours) loadMail()
        else markVisited({ member: answer.member, newest: answer.places[0]?.newest ?? null })
      })
      .catch((err: unknown) => {
        if (!cancelled) setError({ missing: err instanceof ApiError && err.status === 404, text: err instanceof Error ? err.message : String(err) })
      })
    return () => {
      cancelled = true
    }
  }, [handle, attempt, loadMail])

  function reload() {
    setError(null)
    setAttempt((count) => count + 1)
  }
  useRefreshOnReturn(() => {
    setChanges({})
    reload()
  })

  const name = visit?.member.name ?? `@${visit?.member.handle ?? handle}`
  const title = !visit ? t('community.island') : visit.isYours ? t('community.yourIsland') : t('community.islandOf', { name })
  usePageMeta({ title })

  const current = (session: PublicSession) => ({ ...session, ...changes[session.id] })
  const isNew = (session: PublicSession) => !visit?.isYours && Date.parse(session.startedAt) > since

  function change(id: number, now: Partial<PublicSession>) {
    setChanges((all) => ({ ...all, [id]: { ...all[id], ...now } }))
  }
  const setKudos = (id: number, { count, gave }: KudosSummary) => change(id, { kudosCount: count, gaveKudos: gave })
  const open = (session: PublicSession, write = false) => setOpened({ session, write })

  function openMailbox() {
    setBoxOpen(true)
    // They count as seen from now on, but keep their "New" while you read them
    const newest = mail?.notes[0]
    if (!visit?.isYours || !mail || !newest || mail.newCount === 0) return
    markNotesSeen(newest.id)
      .then(() => setMail((now) => now && { ...now, newCount: 0 }))
      .catch(() => {
        // the mailbox still says they're new, so next time tries again
      })
  }

  // One kind on the board: a window on computers, further down the page elsewhere
  function showKind(next: Kind | null) {
    setOpened(null)
    setKind(next)
    if (desk) setShowAll(true)
    else board.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const places = (visit?.places ?? []).map((place) => ({ ...place, newest: current(place.newest) }))
  // Each piece with sessions, and the plot of the first one: a card hangs beside that
  const pieces = visit ? piecesOn(visit.island).flatMap((spot) => {
    const place = places.find(({ piece }) => piece === spot.piece)
    return place ? [{ ...spot, place }] : []
  }) : []
  const beside = pieces.filter(({ place }, index) => pieces.findIndex((other) => other.place === place) === index)
  // The little list starts with what has no piece here, as nothing else on the picture shows it
  const without = places.filter((place) => !beside.some((spot) => spot.place === place))
  const lines = places.filter((place) => [...without, ...places.filter((other) => !without.includes(other))].slice(0, LINES).includes(place))

  const shared = visit && places.length > 0 && (
    <SharedSessions
      handle={handle}
      isYours={visit.isYours}
      places={places}
      total={visit.sharedSessions}
      kind={kind}
      attempt={attempt}
      current={current}
      isNew={isNew}
      onKind={setKind}
      onOpen={open}
      onKudos={setKudos}
    />
  )
  const page = visit && authorPage(visit.member)
  const records = page && (
    <Link to={page} className="clay-button">
      {t('community.records')}
    </Link>
  )
  const openedPlace = opened && places.find((place) => sameKind(place, { type: sessionKind(opened.session), sport: opened.session.sport ?? null }))
  const newNotes = mail?.newCount ?? 0

  return (
    <>
      <Scene look="sea visit" title={title} fit={signFit(title)} back={{ to: '/dashboard/feed', label: t('community.neighbourhood') }}>
        {!visit && !error && (
          <div aria-live="polite" className="scene-note sea-quiet">
            <img src={pictureUrl('isle-boat', night)} width={116} height={50} alt="" />
            <p>{t('community.loadingVisit')}</p>
            <p>{t('auth.wakeNote')}</p>
          </div>
        )}
        {!visit && error && !online && (
          <div className="cream sea-quiet">
            <OfflineCard onRetry={reload} />
          </div>
        )}
        {!visit && error && online && (
          <div className="scene-note sea-quiet">
            <img src={pictureUrl('isle-boat', night)} width={116} height={50} alt="" />
            <p role="alert" className={error.missing ? undefined : 'scene-problem'}>
              {error.missing ? t('community.noIsland', { handle }) : error.text}
            </p>
            {error.missing ? (
              <Link to="/dashboard/feed" className="clay-button mt-2">
                {t('community.backToBay')}
              </Link>
            ) : (
              <button type="button" onClick={reload} className="clay-button mt-2">
                {t('tracker.dashboard.tryAgain')}
              </button>
            )}
          </div>
        )}

        {visit && (
          <section ref={isle} aria-label={t('community.onIsland')} className="visit-isle">
            <Isle island={visit.island} />
            {pieces.map(({ plot, style, place }) => (
              <PieceButton key={plot} place={place} style={style} onOpen={() => open(place.newest)} />
            ))}
            <GardenPip visible={visible} className="isle-pip" />
            {(visit.isYours || places.length > 0) && (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={visit.isYours ? t('community.mailboxNew', { count: newNotes }) : t('community.leaveNote', { name })}
                onClick={openMailbox}
                className="visit-mail"
                style={MAILBOX}
              >
                <img src={pictureUrl(newNotes > 0 ? 'isle-box-open' : 'isle-box', night)} alt="" draggable={false} />
                {newNotes > 0 && <i aria-hidden="true">{newNotes}</i>}
              </button>
            )}
          </section>
        )}
        {desk && beside.length > 0 && (
          <ul aria-label={t('community.newest')} className="visit-tags">
            {beside.map(({ plot, place }) => (
              <NoticeCard
                key={plot}
                plot={plot}
                session={place.newest}
                isYours={visit!.isYours}
                isNew={isNew(place.newest)}
                onOpen={() => open(place.newest)}
                onKudos={setKudos}
              />
            ))}
          </ul>
        )}
        {visit?.isYours && (
          <p className="scene-note visit-own">
            <span>
              {t('community.asSeen')}{' '}
              <Link to="/dashboard" className="underline">
                {t('community.fullIsland')}
              </Link>
            </span>
            <Link to={BUILD_PATH} className="clay-button clay-orange">
              {t('community.build')}
            </Link>
          </p>
        )}

        {visit && !desk && (
          <section aria-labelledby="visit-all" className="sea-board">
            <h2 ref={board} id="visit-all" className="sr-only scroll-mt-28">
              {t('community.allShared')}
            </h2>
            {shared || <Nothing isYours={visit.isYours} name={name} />}
            {records}
          </section>
        )}
        {visit && desk && (
          <section aria-labelledby="visit-all" className="cream visit-all">
            <h2 id="visit-all">
              {t('community.allShared')} <small>{visit.sharedSessions}</small>
            </h2>
            {places.length === 0 && <Nothing isYours={visit.isYours} name={name} />}
            <ul>
              {lines.map(({ newest }) => (
                <li key={newest.id}>
                  <button type="button" aria-haspopup="dialog" onClick={() => open(newest)}>
                    <TypeGlyph type={sessionKind(newest)} sport={newest.sport} ownActivity={newest.ownActivity} size={17} />
                    <b>{sessionTitle(newest)}</b>
                    <small>{formatDay(newest.startedAt)}</small>
                  </button>
                </li>
              ))}
            </ul>
            <p>
              {places.length > 0 && (
                <button type="button" aria-haspopup="dialog" onClick={() => showKind(null)} className="clay-button clay-orange">
                  {t('community.seeAll')}
                </button>
              )}
              {records}
            </p>
          </section>
        )}
      </Scene>

      {desk && showAll && (
        <Dialog wood rise closeOnBackdrop title={t('community.allShared')} onClose={() => setShowAll(false)}>
          <div className="visit-window">{shared}</div>
        </Dialog>
      )}
      {boxOpen && visit?.isYours && <Mailbox mail={mail} error={mailError} onRetry={loadMail} onClose={() => setBoxOpen(false)} />}
      {boxOpen && visit && !visit.isYours && (
        <LeaveNote
          name={name}
          places={places}
          onPick={(id) => {
            const picked = places.find(({ newest }) => newest.id === id)
            setBoxOpen(false)
            if (picked) open(picked.newest, true)
          }}
          onClose={() => setBoxOpen(false)}
        />
      )}
      {opened && visit && (
        <SessionNotice
          key={opened.session.id}
          session={current(opened.session)}
          isYours={visit.isYours}
          write={opened.write}
          onChange={change}
          onClose={() => setOpened(null)}
        >
          {openedPlace && openedPlace.sessions > 1 && !sameKind(kind, openedPlace) && (
            <button type="button" onClick={() => showKind({ type: openedPlace.type, sport: openedPlace.sport })} className="clay-button notes-more">
              {t('community.sameKind', { kind: kindName(openedPlace), count: openedPlace.sessions })}
            </button>
          )}
        </SessionNotice>
      )}
    </>
  )
}

// A piece of the island you can tap: it opens the newest session there. The little round picture on it says what it is.
function PieceButton({ place, style, onOpen }: { place: IslandPlace; style: { left: string; top: string; width: string }; onOpen: () => void }) {
  const { newest } = place
  const { ownActivity, sport } = newest
  return (
    <button type="button" aria-haspopup="dialog" aria-label={`${kindName(place)}: ${sessionTitle(newest)}`} onClick={onOpen} className="visit-piece" style={style}>
      <span>
        <TypeGlyph type={sessionKind(newest)} sport={sport} ownActivity={ownActivity} size={16} />
      </span>
    </button>
  )
}

function Nothing({ isYours, name }: { isYours: boolean; name: string }) {
  const { t } = useTranslation()
  return (
    <div className="scene-note">
      <h3 className="font-world text-lg font-extrabold">{t('community.emptyTitle')}</h3>
      <p className="mt-1">{isYours ? t('community.nothingYours') : t('community.nothingShared', { name })}</p>
    </div>
  )
}
