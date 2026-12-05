import { Link } from 'react-router'
import { sessionLine, type SessionListItem } from '../../lib/tracker'
import SessionTypeIcon from './SessionTypeIcon'
import VisibilityPill from './VisibilityPill'

type Props = {
  session: SessionListItem
}

// One saved session in a list, linking to its page: a dumbbell for the gym or a mountain for
// bouldering, the title with who can see it, and a line with the day and totals under them
export default function SessionRow({ session }: Props) {
  return (
    <Link to={`/dashboard/sessions/${session.id}`} className="group flex min-h-16 items-center gap-3 py-3">
      <SessionTypeIcon type={session.type} />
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
