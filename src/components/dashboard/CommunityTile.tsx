import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { feedAuthor, type FeedItem } from '../../lib/feed'
import { formatDay, placeName, sessionNumber, sessionTitle } from '../../lib/tracker'
import MemberAvatar from '../publicTracker/MemberAvatar'
import DashTile from './DashTile'

const nameLink = 'font-semibold text-slate-900 hover:text-accent-700 hover:underline dark:text-white dark:hover:text-accent-400'

function ThumbIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  )
}

// One line of the Community tile: who, which session, when and its number, and its kudos
function CommunityRow({ item }: { item: FeedItem }) {
  const { t } = useTranslation()
  const { session, author } = item
  const { name, page } = feedAuthor(t, item)
  const kudos = session.kudosCount ?? 0
  const meta = [formatDay(session.startedAt), sessionNumber(session), session.place ? placeName(session.place) : null].filter(Boolean)
  return (
    <li className="flex min-h-15 items-center gap-3 py-2.5">
      <MemberAvatar name={author.name} avatar={author.avatar} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-slate-700 dark:text-slate-300">
          {page ? (
            <Link to={page} className={nameLink}>
              {name}
            </Link>
          ) : (
            <span className="font-semibold text-slate-900 dark:text-white">{name}</span>
          )}
          {' · '}
          {sessionTitle(session)}
        </p>
        <p className="truncate text-[13px] text-slate-500 dark:text-slate-400">{meta.join(' · ')}</p>
      </div>
      {kudos > 0 && (
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <ThumbIcon />
          <span aria-hidden="true">{kudos}</span>
          <span className="sr-only">{t('community.kudosCount', { count: kudos })}</span>
        </span>
      )}
    </li>
  )
}

// Home's Community section on phones and tablets (computers have it in Pip's garden, GardenStall): the newest
// sessions anyone shared, and See all for the feed. Home loads them (along with everything else) before it shows;
// if they couldn't load, Home leaves this out.
export default function CommunityTile({ items }: { items: FeedItem[] }) {
  const { t } = useTranslation()

  return (
    <DashTile
      title={t('community.title')}
      aside={
        <Link to="/dashboard/feed" className="-my-3 inline-flex min-h-11 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400">
          {t('community.seeAll')}
        </Link>
      }
    >
      {items.length === 0 && <p className="text-sm leading-relaxed">{t('community.homeEmpty')}</p>}
      {items.length > 0 && (
        <ul className="-my-3 divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => (
            <CommunityRow key={item.session.id} item={item} />
          ))}
        </ul>
      )}
    </DashTile>
  )
}
