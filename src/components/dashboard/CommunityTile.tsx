import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRefreshOnReturn } from '../../hooks/useRefreshOnReturn'
import { getFeed, type FeedItem } from '../../lib/feed'
import { authorPage } from '../../lib/publicTracker'
import { formatDay, placeName, sessionNumber } from '../../lib/tracker'
import MemberAvatar from '../publicTracker/MemberAvatar'
import DashTile from './DashTile'

// How many of the newest shared sessions Home shows
const SHOWN = 3

const nameLink = 'font-semibold text-slate-900 hover:text-accent-700 hover:underline dark:text-white dark:hover:text-accent-400'

// One line of the Community tile: who, which session, when and its number, and its kudos
function CommunityRow({ item }: { item: FeedItem }) {
  const { t } = useTranslation()
  const { session, author, isYours } = item
  const name = isYours ? t('community.you') : (author.name ?? t('publicTracker.aMember'))
  const page = authorPage(author)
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
          {session.title}
        </p>
        <p className="truncate text-[13px] text-slate-500 dark:text-slate-400">{meta.join(' · ')}</p>
      </div>
      {kudos > 0 && (
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 10v12" />
            <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
          </svg>
          <span aria-hidden="true">{kudos}</span>
          <span className="sr-only">{t('community.kudosCount', { count: kudos })}</span>
        </span>
      )}
    </li>
  )
}

// Home's Community section: the newest sessions anyone shared, and See all for the feed. It loads on its
// own, so Home still works if it doesn't; then it simply isn't there.
export default function CommunityTile() {
  const { t } = useTranslation()
  const [items, setItems] = useState<FeedItem[] | null>(null)
  const [failed, setFailed] = useState(false)
  // Goes up when you come back to Home after a while, which loads the newest sessions again
  const [round, setRound] = useState(0)

  useRefreshOnReturn(() => setRound((count) => count + 1))

  useEffect(() => {
    let cancelled = false
    getFeed(undefined, SHOWN)
      .then((page) => {
        if (cancelled) return
        setItems(page.sessions)
        setFailed(false)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [round])

  if (failed) return null

  return (
    <DashTile
      title={t('community.title')}
      aside={
        <Link to="/dashboard/feed" className="-my-3 inline-flex min-h-11 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400">
          {t('community.seeAll')}
        </Link>
      }
    >
      {!items && <p className="text-sm text-slate-500 dark:text-slate-400">{t('community.loading')}</p>}
      {items?.length === 0 && <p className="text-sm leading-relaxed">{t('community.homeEmpty')}</p>}
      {items && items.length > 0 && (
        <ul className="-my-3 divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => (
            <CommunityRow key={item.session.id} item={item} />
          ))}
        </ul>
      )}
    </DashTile>
  )
}
