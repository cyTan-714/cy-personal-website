import { useTranslation } from 'react-i18next'
import type { RecentVisit } from '../../lib/stats'
import { dayLabel, formatTime } from '../../lib/tracker'

type Props = {
  visits: RecentVisit[] // newest first
}

// The latest visits, newest first: the page each one started on, when, where it came from, and the
// visitor's shortened IP address. The API deletes the IP after 60 days, and then the row says so.
export default function RecentVisits({ visits }: Props) {
  const { t } = useTranslation()

  if (visits.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">{t('stats.noVisits')}</p>
  }

  return (
    <ol className="divide-y divide-slate-100 dark:divide-slate-800">
      {visits.map((visit, index) => {
        const page = visit.path === '/' ? t('stats.homepage') : visit.path
        return (
          // The list is replaced as a whole with each answer, so its place in the list is a fine key.
          // On a phone the IP is a line of its own; from sm up it's a column on the right.
          <li
            key={`${visit.at}-${index}`}
            className="grid gap-x-4 gap-y-0.5 py-3 text-sm first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline"
          >
            <div className="min-w-0">
              {/* truncate cuts a long path short with "…"; title shows all of it on hover */}
              <p className="truncate font-medium text-slate-900 dark:text-white" title={page}>
                {page}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {dayLabel(visit.at)} · {formatTime(visit.at)}
                {visit.referrer && ` · ${t('stats.fromSite', { site: visit.referrer })}`}
              </p>
            </div>
            {/* An address in a fixed-width font, so its parts line up; "IP deleted" in the usual one */}
            <p
              className={`text-xs ${visit.shortenedIp ? 'font-mono text-slate-600 tabular-nums dark:text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}
            >
              <span className="sr-only">{t('stats.ipAddress')}: </span>
              {visit.shortenedIp ?? t('stats.ipDeleted')}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
