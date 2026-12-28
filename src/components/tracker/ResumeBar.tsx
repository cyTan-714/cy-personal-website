import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useSessionClock } from '../../hooks/useSessionClock'
import { pendingTitle, resumePath, type PendingSession } from '../../lib/pendingSession'
import { sessionProgress } from '../../lib/sessionProgress'

type Props = {
  session: PendingSession
}

// A dark bar that takes you back to the session in progress on this device, from any tracker page.
// On phones it floats just above the tab bar; from 640px wide it sits at the top of the page.
export default function ResumeBar({ session }: Props) {
  const { t } = useTranslation()
  const clock = useSessionClock(session)

  return (
    <Link
      to={resumePath(session)}
      className="fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 flex min-h-14 items-center gap-3 rounded-2xl bg-slate-900 py-2 pr-2 pl-4 text-white shadow-lg shadow-slate-900/25 sm:static sm:mb-8 sm:max-w-md dark:bg-white dark:text-slate-900 dark:shadow-black/40"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent-400 dark:bg-accent-600" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">
          {pendingTitle(session)}
          {clock && <span className="tabular-nums"> · {clock}</span>}
        </span>
        <span className="block truncate text-xs text-slate-300 dark:text-slate-600">{sessionProgress(t, session)}</span>
      </span>
      <span className="inline-flex min-h-10 shrink-0 items-center rounded-xl bg-accent-400 px-3.5 text-sm font-semibold text-slate-950 dark:bg-accent-700 dark:text-white">
        {t('tracker.resumeBar.resume')}
      </span>
    </Link>
  )
}
