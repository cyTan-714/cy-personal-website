import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { IslandPlace } from '../../lib/community'
import type { Mailbox as Mail } from '../../lib/notes'
import { formatDay, sessionKind, sessionTitle } from '../../lib/tracker'
import Dialog from '../Dialog'
import TypeGlyph from '../tracker/TypeGlyph'
import NoteSlip from './NoteSlip'

type MailboxProps = {
  mail: Mail | null
  error: string | null
  onRetry: () => void
  onClose: () => void
}

// Your own mailbox: the newest notes your neighbours left on your sessions
export function Mailbox({ mail, error, onRetry, onClose }: MailboxProps) {
  const { t } = useTranslation()
  return (
    <Dialog wood sheet rise closeOnBackdrop title={t('community.mailbox')} onClose={onClose}>
      <div className="cream notes">
        {!mail && !error && <p aria-live="polite">{t('community.notesLoading')}</p>}
        {!mail && error && (
          <div>
            <p role="alert" className="scene-problem">
              {error}
            </p>
            <button type="button" onClick={onRetry} className="clay-button mt-2">
              {t('tracker.dashboard.tryAgain')}
            </button>
          </div>
        )}
        {mail?.notes.length === 0 && <p>{t('community.mailboxEmpty')}</p>}
        {mail && mail.notes.length > 0 && (
          <ul>
            {mail.notes.map(({ id, author, text, createdAt, isNew, session }) => (
              <NoteSlip key={id} author={author} isNew={isNew} text={text} at={createdAt}>
                <Link to={`/dashboard/sessions/${session.id}`} className="note-about">
                  <TypeGlyph type={session.type} sport={session.sport} ownActivity={null} size={16} />
                  <span>{sessionTitle({ ...session, ownActivity: null, trainedAs: null })}</span>
                </Link>
              </NoteSlip>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}

type LeaveNoteProps = {
  name: string
  places: IslandPlace[]
  onPick: (sessionId: number) => void
  onClose: () => void
}

// A neighbour's mailbox: a note always goes with a session, so it asks which one
export function LeaveNote({ name, places, onPick, onClose }: LeaveNoteProps) {
  const { t } = useTranslation()
  const open = places.filter(({ newest }) => newest.notesCount !== undefined)
  return (
    <Dialog wood sheet rise closeOnBackdrop title={t('community.leaveNote', { name })} onClose={onClose}>
      <div className="cream notes">
        <p>{t(open.length === 0 ? 'community.mailboxShut' : 'community.mailboxPick', { name })}</p>
        {open.length > 0 && (
          <ul>
            {open.map(({ newest }) => (
              <li key={newest.id}>
                <button type="button" onClick={() => onPick(newest.id)} className="note-pick">
                  <TypeGlyph type={sessionKind(newest)} sport={newest.sport} ownActivity={newest.ownActivity} size={20} />
                  <b>{sessionTitle(newest)}</b>
                  <small>{formatDay(newest.startedAt)}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
