import { useTranslation } from 'react-i18next'
import type { PublicClimb } from '../../lib/publicTracker'
import { gradeLabel, type GradeSystem } from '../../lib/tracker'

type Props = {
  climbs: PublicClimb[] // in the order they were logged
  system: GradeSystem
  sends: number
}

type Status = 'flash' | 'sent' | 'project'

// The icon for how a problem went: a lightning bolt for a flash, a tick for a send, a ring for one
// that's still a project
function StatusIcon({ status }: { status: Status }) {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      {status === 'flash' && <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />}
      {status === 'sent' && <path d="M20 6 9 17l-5-5" />}
      {status === 'project' && <circle cx="12" cy="12" r="8" />}
    </svg>
  )
}

// A bouldering session's problems as chips, green for the ones sent and grey for the rest, then how
// many were sent and a key to the icons
export default function ProblemChips({ climbs, system, sends }: Props) {
  const { t } = useTranslation()
  const statuses: Status[] = ['flash', 'sent', 'project']

  return (
    <>
      <ul aria-label={t('publicTracker.problems')} className="mt-4 flex flex-wrap gap-2">
        {climbs.map((climb, index) => {
          const status: Status = climb.isFlash ? 'flash' : climb.sent ? 'sent' : 'project'
          return (
            // The problems never change order on the page, so their place is a fine key
            <li
              key={index}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold ${
                climb.sent
                  ? 'bg-accent-50 text-accent-800 dark:bg-accent-400/10 dark:text-accent-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <span aria-hidden="true">{climb.grade}</span>
              <StatusIcon status={status} />
              <span className="sr-only">
                {gradeLabel(t, system, climb.grade)}, {t(`publicTracker.status.${status}`)}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="mt-3.5 flex flex-wrap justify-between gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
        <p>
          <strong className="font-semibold text-slate-900 dark:text-white">{t('tracker.bouldering.sendCount', { count: sends })}</strong>{' '}
          {t('publicTracker.ofTried', { count: climbs.length })}
        </p>
        <p aria-hidden="true" className="flex flex-wrap gap-x-3.5 gap-y-1 text-slate-500 dark:text-slate-400">
          {statuses.map((status) => (
            <span key={status} className="inline-flex items-center gap-1">
              <StatusIcon status={status} />
              {t(`publicTracker.legend.${status}`)}
            </span>
          ))}
        </p>
      </div>
    </>
  )
}
