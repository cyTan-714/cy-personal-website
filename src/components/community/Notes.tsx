import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../lib/api'
import { NOTE_LENGTH, deleteNote, getNotes, leaveNote, type SessionNotes } from '../../lib/notes'
import NoteSlip from './NoteSlip'

type Props = {
  sessionId: number
  isYours: boolean // your own session
  write?: boolean // you came to write one, so the box is ready for it
  isPrivate?: boolean // nobody else can see the session, so nobody can leave a note either
  titled?: boolean // false: what it's on already says what it is
  onCount?: (count: number) => void
}

const COUNT_FROM = NOTE_LENGTH - 60 // the letters left are only worth knowing near the end

// The notes members left on a session, oldest first, and a box to add yours. Whoever wrote a note can take it back, and
// whoever's session it is can take any note off it.
export default function Notes({ sessionId, isYours, write = false, isPrivate = false, titled = true, onCount }: Props) {
  const { t } = useTranslation()
  const fieldId = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  const [found, setFound] = useState<SessionNotes | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getNotes(sessionId)
      .then((answer) => {
        if (!cancelled) setFound(answer)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [sessionId, attempt])

  const ready = found !== null
  useEffect(() => {
    if (ready && write) field.current?.focus()
  }, [ready, write])

  function show(notes: SessionNotes['notes']) {
    setFound((now) => now && { ...now, notes })
    onCount?.(notes.length)
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    if (!found || sending || text.trim() === '') return
    setSending(true)
    setSendError(null)
    try {
      const note = await leaveNote(sessionId, text)
      show([...found.notes, note])
      setText('')
    } catch (err) {
      const tooMany = err instanceof ApiError && err.status === 429
      setSendError(tooMany ? t('community.notesTooMany') : err instanceof Error ? err.message : String(err))
    } finally {
      setSending(false)
    }
  }

  async function remove(noteId: number) {
    await deleteNote(sessionId, noteId)
    if (found) show(found.notes.filter(({ id }) => id !== noteId))
  }

  // Nobody writes the first note on their own session
  const canWrite = isYours ? found?.notesOn && !isPrivate && found.notes.length > 0 : found?.canWrite
  const none = !isYours ? (found?.notesOn ? 'notesNone' : 'notesOff') : isPrivate ? 'notesPrivate' : found?.notesOn ? 'notesNoneYours' : 'notesOffYours'

  return (
    <section aria-labelledby={titled ? `${fieldId}-title` : undefined} className="notes">
      {titled && <h3 id={`${fieldId}-title`}>{t('community.notes')}</h3>}
      {!found && !error && <p aria-live="polite">{t('community.notesLoading')}</p>}
      {error && (
        <div>
          <p role="alert" className="scene-problem">
            {error}
          </p>
          <button
            type="button"
            onClick={() => {
              setError(null)
              setAttempt((count) => count + 1)
            }}
            className="clay-button mt-2"
          >
            {t('tracker.dashboard.tryAgain')}
          </button>
        </div>
      )}
      {found?.notes.length === 0 && <p>{t(`community.${none}`)}</p>}
      {found && found.notes.length > 0 && (
        <ul>
          {found.notes.map((note) => (
            <NoteSlip key={note.id} author={note.author} isYours={note.isYours} text={note.text} at={note.createdAt} onDelete={note.canDelete ? () => remove(note.id) : undefined} />
          ))}
        </ul>
      )}
      {canWrite && (
        <form onSubmit={send}>
          <label htmlFor={fieldId} className="sr-only">
            {t('community.noteLabel')}
          </label>
          <textarea
            ref={field}
            id={fieldId}
            rows={2}
            maxLength={NOTE_LENGTH}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t(isYours ? 'community.noteAnswer' : 'community.notePlaceholder')}
          />
          {sendError && (
            <p role="alert" className="scene-problem">
              {sendError}
            </p>
          )}
          <p>
            <small>{text.length >= COUNT_FROM ? t('community.noteLeft', { count: NOTE_LENGTH - text.length }) : t('community.noteWho')}</small>
            <button type="submit" disabled={sending || text.trim() === ''} className="clay-button clay-orange">
              {t(sending ? 'community.noteSending' : 'community.noteSend')}
            </button>
          </p>
        </form>
      )}
    </section>
  )
}
