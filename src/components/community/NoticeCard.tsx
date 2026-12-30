import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { feedAuthor, type FeedItem } from '../../lib/feed'
import type { KudosSummary } from '../../lib/publicTracker'
import { formatDay, sessionNumber, sessionTitle } from '../../lib/tracker'
import KudosButton from '../publicTracker/KudosButton'
import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = {
  item: FeedItem
  onOpen: () => void
  onKudos: (sessionId: number, kudos: KudosSummary) => void
}

// One shared session as a card pinned to the notice board. Its title opens everything there is to see about it.
export default function NoticeCard({ item, onOpen, onKudos }: Props) {
  const { t } = useTranslation()
  const { session, author, isYours } = item
  const { name, page } = feedAuthor(t, item)
  return (
    <li className="cream sea-card">
      <p>
        <MemberAvatar name={author.name} avatar={author.avatar} size="xs" />
        {page ? <Link to={page}>{name}</Link> : <span>{name}</span>}
        <small>{formatDay(session.startedAt)}</small>
      </p>
      <button type="button" aria-haspopup="dialog" onClick={onOpen}>
        <b>{sessionTitle(session)}</b>
        <small>{sessionNumber(session)}</small>
      </button>
      <KudosButton session={session} canGive={!isYours} onChange={onKudos} />
    </li>
  )
}
