import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import {
  WALLS,
  WALL_NAMES,
  clearMyRoom,
  getMyRoom,
  sameRoom,
  saveMyRoom,
  thingsFor,
  wallPicture,
  type MyRoom,
  type RoomDraft,
  type RoomLayout,
  type RoomSpot,
  type VisitedRoom,
} from '../../lib/rooms'

export type RoomPart = 'wall' | RoomSpot
const PARTS: RoomPart[] = ['wall', 'left', 'front', 'right']

type Props = {
  inside: VisitedRoom // as it's saved
  draft: RoomDraft | null // null: nothing changed
  part: RoomPart
  onPart: (part: RoomPart) => void
  onDraft: (draft: RoomDraft | null) => void
  onSaved: (room: RoomLayout) => void
  onClose: () => void
}

// Changing your own room (Part 170): the wall's colour and what stands in the three spots, all free from the start. You see
// it at once; your neighbours do once you save.
export default function RoomChanger({ inside, draft, part, onPart, onDraft, onSaved, onClose }: Props) {
  const { t } = useTranslation()
  const night = useIsDark()
  const title = useRef<HTMLHeadingElement>(null)
  const row = useRef<HTMLUListElement>(null)
  const [mine, setMine] = useState<MyRoom | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { place } = inside
  const room = draft?.room ?? inside.room

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // the walls, so a colour is there as soon as you pick it
    for (const wall of WALL_NAMES) {
      const picture = wallPicture(place, wall)
      if (picture) new Image().src = pictureUrl(picture, document.documentElement.classList.contains('dark'))
    }
  }, [place])

  // Only to know the way back to the standard room; without it you can still change yours
  useEffect(() => {
    let cancelled = false
    getMyRoom(place)
      .then((answer) => {
        if (!cancelled) setMine(answer)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [place])

  // What's there now is in sight, however far along the row it is
  useEffect(() => {
    const picked = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (row.current && picked) row.current.scrollLeft = picked.offsetLeft - (row.current.clientWidth - picked.offsetWidth) / 2
  }, [part])

  // The same as what's saved is no change
  function change(next: RoomDraft | null) {
    onDraft(next && (next.asStandard || !sameRoom(next.room, inside.room)) ? next : null)
    setError(null)
  }
  const choose = (chosen: Partial<RoomLayout>) => change({ room: { ...room, ...chosen }, asStandard: false })

  async function save() {
    if (!draft) return
    setSaving(true)
    setError(null)
    try {
      const saved = await (draft.asStandard ? clearMyRoom(place) : saveMyRoom(place, draft.room))
      onSaved(saved.room)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  const canReset = mine && !draft?.asStandard && (mine.changed || draft !== null)
  return (
    <section aria-labelledby="room-change" className="cream build-panel room-change">
      <h2 ref={title} id="room-change" tabIndex={-1} className="sr-only">
        {t('community.roomChange')}
      </h2>
      <div role="group" aria-label={t('community.roomWhere')} className="room-parts">
        {PARTS.map((name) => (
          <button key={name} type="button" aria-pressed={name === part} onClick={() => onPart(name)} className="clay-button">
            {t(`community.roomParts.${name}`)}
          </button>
        ))}
      </div>
      <ul ref={row} aria-label={t(`community.roomParts.${part}`)} className="build-things">
        {part === 'wall'
          ? WALL_NAMES.map((wall) => (
              <li key={wall}>
                <button type="button" aria-pressed={wall === room.wall} onClick={() => choose({ wall })}>
                  <i aria-hidden="true" className="room-colour" style={{ background: WALLS[wall] }} />
                  <span>{t(`community.roomWalls.${wall}`)}</span>
                </button>
              </li>
            ))
          : thingsFor(place, part).map((thing) => (
              <li key={thing ?? 'empty'}>
                <button type="button" aria-pressed={thing === room[part]} onClick={() => choose({ [part]: thing })}>
                  {thing ? <img src={pictureUrl(`room-${thing}`, night)} alt="" draggable={false} /> : <i aria-hidden="true" />}
                  <span>{thing ? t(`community.roomThings.${thing}`) : t('community.nothingHere')}</span>
                </button>
              </li>
            ))}
      </ul>
      {error && (
        <p role="alert" className="scene-problem">
          {error}
        </p>
      )}
      <div className="build-buttons">
        {canReset && (
          <button type="button" disabled={saving} onClick={() => change({ room: mine.standard, asStandard: true })} className="clay-button">
            {t('community.roomReset')}
          </button>
        )}
        {draft && (
          <button type="button" disabled={saving} onClick={() => change(null)} className="clay-button">
            {t('community.buildUndo')}
          </button>
        )}
        <button type="button" disabled={saving} onClick={onClose} className="clay-button">
          {t('community.roomClose')}
        </button>
        <button type="button" disabled={!draft || saving} onClick={save} className="clay-button clay-orange">
          {saving ? t('community.buildSaving') : t('community.buildSave')}
        </button>
      </div>
    </section>
  )
}
