import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { SessionListItem } from '../../lib/tracker'
import SessionRow from '../tracker/SessionRow'
import SharedExampleLink from '../tracker/SharedExampleLink'
import DashTile from './DashTile'

type Props = {
  sessions: SessionListItem[] // newest first
  className?: string
}

// Your latest sessions, each linking to its page, and a link to all of them. Before your first
// session, it shows what a shared tracker looks like instead.
export default function RecentTile({ sessions, className }: Props) {
  const { t } = useTranslation()
  return (
    <DashTile
      title={t('tracker.dashboard.recent')}
      aside={
        <Link to="/dashboard/sessions" className="-my-3 inline-flex min-h-11 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400">
          {t('tracker.dashboard.seeAll')}
        </Link>
      }
      className={className}
    >
      {sessions.length === 0 ? (
        <>
          <p className="text-sm leading-relaxed">{t('tracker.dashboard.noSessions')}</p>
          <SharedExampleLink className="mt-auto self-start pt-2" />
        </>
      ) : (
        <ul className="-my-3 divide-y divide-slate-100 dark:divide-slate-800">
          {sessions.map((session) => (
            <li key={session.id}>
              <SessionRow session={session} />
            </li>
          ))}
        </ul>
      )}
    </DashTile>
  )
}
