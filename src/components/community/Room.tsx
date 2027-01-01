import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useInView } from '../../hooks/useInView'
import { useIsDark } from '../../hooks/useIsDark'
import { getSharedSessions, type IslandPlace, type Kind } from '../../lib/community'
import { pictureUrl } from '../../lib/island/map'
import type { KudosSummary, PublicSession } from '../../lib/publicTracker'
import { PLATES_SHOWN, WALL, keepRoomDraft, plateAt, readRoomDraft, roomPictures, wallPicture, type RoomDraft, type RoomLayout, type VisitedRoom } from '../../lib/rooms'
import { formatDay, kindName, sessionNumber, sessionTitle } from '../../lib/tracker'
import KudosButton from '../publicTracker/KudosButton'
import ScenePip from '../scene/ScenePip'
import RoomChanger, { type RoomPart } from './RoomChanger'
import RoomSpots from './RoomSpots'
import RoomThings from './RoomThings'

const HOUSE_MIDDLE = 0.546 // of the picture's width

type Props = {
  inside: VisitedRoom
  handle: string
  name: string // its member
  isYours: boolean
  place?: IslandPlace // what they share from it, if anything
  from: string // where on the island it is, for coming closer
  attempt: number // goes up when the page loads again
  current: (session: PublicSession) => PublicSession // with the kudos and notes since it was loaded
  isNew: (session: PublicSession) => boolean
  onReady: (ready: boolean) => void // its pictures are here, so the island can go
  onOpen: (session: PublicSession, write?: boolean) => void
  onKudos: (sessionId: number, kudos: KudosSummary) => void
  onAll: (kind: Kind) => void
  onSaved: (room: RoomLayout) => void // yours, changed
}

// The inside of a place, its front open like a doll's house (Part 169). The newest session is on the big board, a weight
// plate on the wall stands for each older one, and notes hang on the easel. Phones see a part of it, and swipe to look around.
// Your own you can change here (Part 170).
export default function Room({ inside, handle, name, isYours, place, from, attempt, current, isNew, onReady, onOpen, onKudos, onAll, onSaved }: Props) {
  const { t } = useTranslation()
  const night = useIsDark()
  const view = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const { visible } = useInView(view)
  const [ready, setReady] = useState(false)
  const [older, setOlder] = useState<PublicSession[]>([])
  const [first] = useState(() => roomPictures(inside)) // a later change of the room doesn't shut its door
  const [draft, setDraft] = useState<RoomDraft | null>(() => (isYours ? readRoomDraft(handle, inside.place) : null))
  const [part, setPart] = useState<RoomPart | null>(null) // what you're choosing for; null: not changing it
  const [saved, setSaved] = useState(false)
  const changer = useRef<HTMLButtonElement>(null)
  const changing = part !== null

  // The door opens when the room is painted. A picture that can't load doesn't keep it shut.
  useEffect(() => {
    let cancelled = false
    const pictures = first.map((picture) => {
      const image = new Image()
      image.src = pictureUrl(picture, document.documentElement.classList.contains('dark'))
      return image.decode().catch(() => {})
    })
    Promise.all(pictures).then(() => {
      if (cancelled) return
      setReady(true)
      onReady(true)
    })
    return () => {
      cancelled = true
      onReady(false)
    }
  }, [first, onReady])

  // You're in: the keyboard too. Phones start in the middle: the board, Pip and the first plates.
  useLayoutEffect(() => {
    const box = view.current
    if (!ready || !box) return
    title.current?.focus({ preventScroll: true })
    box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2
  }, [ready])

  // Changing it, all of the room fits on the screen. After that the keyboard goes on from the button you came by.
  const wasChanging = useRef(false)
  useLayoutEffect(() => {
    const box = view.current
    if (box && wasChanging.current !== changing) box.scrollLeft = box.scrollWidth * (changing ? HOUSE_MIDDLE : 0.5) - box.clientWidth / 2
    if (wasChanging.current && !changing) changer.current?.focus({ preventScroll: true })
    wasChanging.current = changing
  }, [changing])

  function changeDraft(next: RoomDraft | null) {
    setDraft(next)
    keepRoomDraft(handle, inside.place, next)
  }

  const newestId = place?.newest.id
  const hasOlder = (place?.sessions ?? 0) > 1
  const type = place?.type
  const sport = place?.sport ?? null
  useEffect(() => {
    if (!type || !hasOlder) return
    let cancelled = false
    getSharedSessions(handle, { type, sport })
      .then(({ sessions }) => {
        if (!cancelled) setOlder(sessions.filter(({ id }) => id !== newestId).slice(0, PLATES_SHOWN))
      })
      .catch(() => {
        // the button under the room still leads to all of them, and says what's wrong
      })
    return () => {
      cancelled = true
    }
  }, [handle, type, sport, hasOlder, newestId, attempt])

  const newest = place?.newest
  const notes = newest?.notesCount
  const layout = changing && draft ? draft.room : inside.room
  const wall = wallPicture(layout.wall)
  const cheer = !isYours && (newest?.gaveKudos ?? false)

  return (
    <div className="room" data-ready={ready || undefined} data-changing={changing || undefined}>
      <div aria-hidden="true" className="room-sea" />
      <section ref={view} aria-labelledby="room-title" className="room-view">
        <div className="room-in" style={{ transformOrigin: from }}>
          <img src={pictureUrl(`room-${inside.place}`, night)} alt="" draggable={false} className="room-house" />
          {wall && <img src={pictureUrl(wall, night)} alt="" draggable={false} style={WALL} />}
          <h2 ref={title} id="room-title" tabIndex={-1}>
            {t(`community.things.${inside.place}`)}
          </h2>
          <div className="cream room-board" inert={changing}>
            {newest ? (
              <>
                <button type="button" aria-haspopup="dialog" onClick={() => onOpen(newest)}>
                  <b>{sessionTitle(newest)}</b>
                  <span data-new={isNew(newest) || undefined}>
                    {isNew(newest) && `${t('community.new')} · `}
                    {formatDay(newest.startedAt)}
                  </span>
                </button>
                <strong>{sessionNumber(newest)}</strong>
                <KudosButton session={newest} canGive={!isYours} onChange={onKudos} />
              </>
            ) : (
              <p className="room-nothing">{isYours ? t('community.nothingYours') : t('community.nothingShared', { name })}</p>
            )}
          </div>
          {older.length > 0 && hasOlder && (
            <ul aria-label={t('community.olderHere')} inert={changing}>
              {older.map(current).map((session, index) => {
                const { picture, style } = plateAt(index)
                return (
                  <li key={session.id}>
                    <button type="button" aria-haspopup="dialog" onClick={() => onOpen(session)} className="room-plate" style={style}>
                      <img src={pictureUrl(picture, night)} alt="" draggable={false} />
                      <span>
                        <b>{sessionTitle(session)}</b>
                        <small>{formatDay(session.startedAt)}</small>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {newest && notes !== undefined ? (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${t('community.notes')}, ${sessionTitle(newest)}: ${t('community.noteCount', { count: notes })}`}
              inert={changing}
              onClick={() => onOpen(newest, !isYours)}
              className="room-easel"
            >
              <img src={pictureUrl(notes > 0 ? 'room-notes' : 'room-notes-empty', night)} alt="" draggable={false} />
              {notes > 0 && <i aria-hidden="true">{notes}</i>}
            </button>
          ) : (
            <img src={pictureUrl('room-notes-empty', night)} alt="" draggable={false} className="room-easel" />
          )}
          {visible && <ScenePip move="lift" cheer={cheer || saved} className="room-pip" />}
          {changing ? <RoomSpots room={layout} part={part} onPart={setPart} /> : <RoomThings room={layout} cheer={cheer} />}
        </div>
      </section>
      {changing && (
        <RoomChanger
          inside={inside}
          draft={draft}
          part={part}
          onPart={setPart}
          onDraft={changeDraft}
          onSaved={(room) => {
            changeDraft(null)
            onSaved(room)
            setSaved(true)
            setPart(null)
          }}
          onClose={() => setPart(null)}
        />
      )}
      {!changing && (isYours || hasOlder) && (
        <p className="room-foot">
          {isYours && (
            <button
              ref={changer}
              type="button"
              onClick={() => {
                setSaved(false)
                setPart('wall')
              }}
              className="clay-button clay-orange"
            >
              {t('community.roomChange')}
            </button>
          )}
          {place && hasOlder && (
            <button type="button" aria-haspopup="dialog" onClick={() => onAll(place)} className="clay-button">
              {t('community.sameKind', { kind: kindName(place), count: place.sessions })}
            </button>
          )}
        </p>
      )}
    </div>
  )
}
