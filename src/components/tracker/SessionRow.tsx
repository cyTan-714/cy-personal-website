import { Link } from 'react-router'
import { sessionLine, type SessionListItem } from '../../lib/tracker'
import VisibilityPill from './VisibilityPill'

type Props = {
  session: SessionListItem
}

// One saved session in a list, linking to its page: a dumbbell for the gym or a mountain for
// bouldering, the title with who can see it, and a line with the day and totals under them
export default function SessionRow({ session }: Props) {
  const gym = session.type === 'gym'
  return (
    <Link to={`/dashboard/sessions/${session.id}`} className="group flex min-h-16 items-center gap-3 py-3">
      <span
        aria-hidden="true"
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
          gym
            ? 'bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400'
            : 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300'
        }`}
      >
        {gym ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate font-medium text-slate-900 group-hover:text-accent-700 dark:text-white dark:group-hover:text-accent-400">
            {session.title}
          </span>
          <VisibilityPill visibility={session.visibility} />
        </span>
        {/* The whole width under the title, so the day, place and totals fit, on two lines if need be */}
        <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">{sessionLine(session)}</span>
      </span>
    </Link>
  )
}
