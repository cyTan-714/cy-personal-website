import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { sessionKind, sessionMeta, sessionNumber, sessionTitle, type SessionListItem } from '../../lib/tracker'
import RouteOutline from './RouteOutline'
import SessionTypeIcon from './SessionTypeIcon'
import { recordBadge } from './trackerStyles'

type Props = {
  session: SessionListItem
}

// One saved session in a list, linking to its page: its kind's icon (SessionTypeIcon), the title with the day, length or place and who can see it under it, a PR badge when it
// set a personal record, a run's or hike's route as a small picture, and the session's number on the
// right (weight lifted, sends, or distance). History and Home's recent sessions share it.
// In the dark phone look (Part 94) the number is in the accent, glowing.
export default function SessionRow({ session }: Props) {
  const { t } = useTranslation()
  const records = session.recordCount ?? 0

  return (
    <Link to={`/dashboard/sessions/${session.id}`} className="group flex min-h-15 items-center gap-3 py-2.5">
      <SessionTypeIcon type={sessionKind(session)} sport={session.sport} ownActivity={session.ownActivity} className="size-9" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-slate-900 group-hover:text-accent-700 dark:text-white dark:group-hover:text-accent-400">
          {sessionTitle(session)}
        </span>
        {/* Allowed two lines, so a long place name doesn't hide who can see it. The day and who can
            see it stay in one piece (nowrap), so the line never breaks inside "Public summary"; a
            place name may wrap. */}
        <span className="desk-row-meta block text-[13px] text-slate-500 dark:text-slate-400">
          {sessionMeta(session).map((part, index, parts) => (
            <span key={index}>
              {index > 0 && ' · '}
              <span className={index === 0 || index === parts.length - 1 ? 'whitespace-nowrap' : undefined}>{part}</span>
            </span>
          ))}
        </span>
      </span>
      {/* Just "PR" to the eye, however many; screen readers hear how many */}
      {records > 0 && (
        <span className={recordBadge}>
          <span aria-hidden="true">{t('tracker.log.recordShort')}</span>
          <span className="sr-only">{t('tracker.sessions.records', { count: records })}</span>
        </span>
      )}
      {/* Only a picture: the row's text already says what it is, so screen readers skip it */}
      {session.routeOutline && session.routeOutline.length > 0 && (
        <span
          className={`desk-row-route flex h-10 w-12 shrink-0 items-center justify-center rounded-[10px] p-1 ${
            session.type === 'hike' ? 'bg-violet-50 dark:bg-violet-400/10' : 'bg-sky-50 dark:bg-sky-400/10'
          }`}
        >
          <RouteOutline pieces={session.routeOutline} type={session.type === 'hike' ? 'hike' : 'run'} width={40} height={32} strokeWidth={2.5} className="h-full w-full" />
        </span>
      )}
      <span className="phone-glow-text shrink-0 font-display font-semibold whitespace-nowrap text-slate-900 dark:text-white max-sm:dark:text-lg max-sm:dark:text-accent-400">
        {sessionNumber(session)}
      </span>
    </Link>
  )
}
