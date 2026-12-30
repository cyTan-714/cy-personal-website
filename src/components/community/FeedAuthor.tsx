import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { islandPath } from '../../lib/community'
import type { SessionAuthor } from '../../lib/publicTracker'
import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = {
  author: SessionAuthor
  isYours: boolean // your own session: "You", linking to your island if you have one
}

const nameLink =
  'inline-flex min-h-11 items-center font-semibold text-slate-900 hover:text-accent-700 hover:underline dark:text-white dark:hover:text-accent-400'

// Who a session in the feed is by: their round picture, their display name ("A member" without one,
// "You" for your own) linking to their island, and their handle under it. Never an email.
export default function FeedAuthor({ author, isYours }: Props) {
  const { t } = useTranslation()
  const name = isYours ? t('community.you') : (author.name ?? t('publicTracker.aMember'))
  const page = islandPath(author)
  return (
    <div className="flex items-center gap-3">
      <MemberAvatar name={author.name} avatar={author.avatar} />
      <div className="min-w-0 leading-tight">
        {page ? (
          <Link to={page} className={`${nameLink} -my-2.5`}>
            {name}
          </Link>
        ) : (
          <p className="font-semibold text-slate-900 dark:text-white">{name}</p>
        )}
        {author.handle && !author.isOwner && <p className="text-[13px] text-slate-500 dark:text-slate-400">@{author.handle}</p>}
      </div>
    </div>
  )
}
