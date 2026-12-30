import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { islandPath } from '../../lib/community'
import type { SessionAuthor } from '../../lib/publicTracker'
import { dayLabel, formatTime } from '../../lib/tracker'
import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = {
  author: SessionAuthor
  isYours?: boolean
  isNew?: boolean
  text: string
  at: string
  onDelete?: () => Promise<void> // only for a note you may take away
  children?: ReactNode // under the note: what it's about, in your mailbox
}

// One note: who wrote it, what it says, and when. Deleting asks once more, right there.
export default function NoteSlip({ author, isYours = false, isNew = false, text, at, onDelete, children }: Props) {
  const { t } = useTranslation()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const page = islandPath(author)
  const name = isYours ? t('community.you') : (author.name ?? t('publicTracker.aMember'))

  async function remove() {
    if (!onDelete) return
    setBusy(true)
    setError(null)
    try {
      await onDelete()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <li className="note-slip" data-new={isNew || undefined}>
      <MemberAvatar name={author.name} avatar={author.avatar} size="sm" />
      <div>
        <p>
          {page && !isYours ? <Link to={page}>{name}</Link> : <b>{name}</b>}
          <small>
            {isNew && `${t('community.new')} · `}
            {dayLabel(at)} · {formatTime(at)}
          </small>
        </p>
        <p className="whitespace-pre-line wrap-anywhere">{text}</p>
        {children}
        {asking && (
          <p className="note-ask">
            <span>{t('community.noteDeleteAsk')}</span>
            <button type="button" disabled={busy} onClick={remove} className="clay-button text-red-800">
              {t('tracker.session.deleteYes')}
            </button>
            <button type="button" autoFocus disabled={busy} onClick={() => setAsking(false)} className="clay-button">
              {t('tracker.session.deleteNo')}
            </button>
          </p>
        )}
        {error && (
          <p role="alert" className="scene-problem">
            {error}
          </p>
        )}
      </div>
      {onDelete && !asking && (
        <button type="button" aria-label={t('community.noteDelete')} onClick={() => setAsking(true)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
          </svg>
        </button>
      )}
    </li>
  )
}
