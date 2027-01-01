import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import type { PublicSession } from '../../lib/publicTracker'
import { sessionTitle } from '../../lib/tracker'

type Props = {
  newest?: PublicSession // the session on the big board: the notes are about that one
  isYours: boolean
  style: { left: string; top: string; width: string } // where it stands
  inert: boolean
  onOpen: () => void
}

// On a 24 x 24 grid
const PENCIL = 'M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20ZM14.5 6l3.5 3.5'
const LETTER = 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM2.5 6.5 12 13l9.5-6.5'

// The easel with the notes. Its label always says so, and an empty one says what you can do with it.
export default function RoomNotes({ newest, isYours, style, inert, onOpen }: Props) {
  const { t } = useTranslation()
  const night = useIsDark()
  const notes = newest ? newest.notesCount : 0 // missing when they're switched off
  const some = notes !== undefined && notes > 0
  const canOpen = newest && notes !== undefined

  const easel = (
    <>
      <img src={pictureUrl(some ? 'room-notes' : 'room-notes-empty', night)} alt="" draggable={false} />
      <b>{t('community.notes')}</b>
      {!some && (
        <span>
          {notes !== undefined && (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d={canOpen && !isYours ? PENCIL : LETTER} />
            </svg>
          )}
          {t(notes === undefined ? 'community.easelOff' : canOpen && !isYours ? 'community.easelLeave' : 'community.easelNone')}
        </span>
      )}
      {some && <i>{notes}</i>}
    </>
  )

  if (!canOpen) return (
    <div className="room-easel" style={style}>
      {easel}
    </div>
  )
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`${t('community.notes')}, ${sessionTitle(newest)}: ${t('community.noteCount', { count: notes })}`}
      inert={inert}
      onClick={onOpen}
      className="room-easel"
      style={style}
    >
      {easel}
    </button>
  )
}
