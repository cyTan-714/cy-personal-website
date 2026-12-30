import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { islandPath } from '../../lib/community'
import type { KudosSummary, PublicSession, SessionAuthor } from '../../lib/publicTracker'
import { formatDay, kindName, sessionKind, sessionNumber, sessionTitle } from '../../lib/tracker'
import KudosButton from '../publicTracker/KudosButton'
import MemberAvatar from '../publicTracker/MemberAvatar'
import TypeGlyph from '../tracker/TypeGlyph'

type Props = {
  session: PublicSession
  isYours: boolean
  author?: SessionAuthor // whose it is; on someone's own island it says what they did instead
  isNew?: boolean // since you were last here
  plot?: string // beside this plot of the island, on computers
  onOpen: () => void
  onKudos: (sessionId: number, kudos: KudosSummary) => void
}

// One shared session as a card: pinned to the notice board, or beside the piece of an island it belongs to. Its title opens
// everything there is to see about it.
export default function NoticeCard({ session, isYours, author, isNew = false, plot, onOpen, onKudos }: Props) {
  const { t, i18n } = useTranslation()
  const page = author && islandPath(author)
  const name = isYours ? t('community.you') : (author?.name ?? t('publicTracker.aMember'))
  const kind = { ...session, type: sessionKind(session) }
  const day = new Date(session.startedAt)
  return (
    <li className="cream sea-card" data-plot={plot}>
      <p>
        {author ? (
          <>
            <MemberAvatar name={author.name} avatar={author.avatar} size="xs" />
            {page ? <Link to={page}>{name}</Link> : <span>{name}</span>}
          </>
        ) : (
          <>
            <TypeGlyph type={kind.type} sport={session.sport} ownActivity={session.ownActivity} size={18} />
            <span>{kindName(kind)}</span>
          </>
        )}
        <small data-new={isNew || undefined}>
          {isNew ? `${t('community.new')} · ${new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' }).format(day)}` : formatDay(session.startedAt)}
        </small>
      </p>
      <button type="button" aria-haspopup="dialog" onClick={onOpen}>
        <b>{sessionTitle(session)}</b>
        <small>
          {sessionNumber(session)}
          {session.notesCount ? (
            <span>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5h16v11H11l-5 4v-4H4z" />
              </svg>
              <span aria-hidden="true">{session.notesCount}</span>
              <span className="sr-only">{t('community.noteCount', { count: session.notesCount })}</span>
            </span>
          ) : null}
        </small>
      </button>
      <KudosButton session={session} canGive={!isYours} onChange={onKudos} />
    </li>
  )
}
