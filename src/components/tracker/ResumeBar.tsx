import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { Link } from 'react-router'
import { counts, pendingTitle, resumePath, type PendingSession } from '../../lib/pendingSession'
import { formatClock } from '../../lib/tracker'

type Props = {
  session: PendingSession
}

// The second line: how far the session has got. "In progress · 5 of 12 sets done"
function progressOf(t: TFunction, session: PendingSession) {
  if (session.reviewing) return t('tracker.log.readyToSave')
  if (session.mode === 'past') return t('tracker.log.beingAdded')
  const inProgress = t('tracker.resumeBar.inProgress')
  if (session.type === 'bouldering') {
    const problems = session.climbs.length
    return problems > 0 ? `${inProgress} · ${t('tracker.resumeBar.problems', { count: problems })}` : inProgress
  }
  let all = 0
  let done = 0
  for (const exercise of session.exercises) {
    all += exercise.sets.length
    done += exercise.sets.filter((set) => counts(session.mode, set)).length
  }
  return all > 0 ? `${inProgress} · ${t('tracker.resumeBar.setsDone', { done, count: all })}` : inProgress
}

// A dark bar that takes you back to the session in progress on this device, from any tracker page.
// On phones it floats just above the tab bar; from 640px wide it sits at the top of the page.
export default function ResumeBar({ session }: Props) {
  const { t } = useTranslation()
  const startedAt = session.mode === 'live' && !session.reviewing ? session.startedAt : null
  const [now, setNow] = useState(() => Date.now())

  // A running session's clock moves on once a second. setNow runs in the timer's callback, not in
  // the effect itself, so it only draws again when the second changes.
  useEffect(() => {
    if (startedAt === null) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [startedAt])

  const clock = startedAt === null ? null : formatClock(Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000)))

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
        <span className="block truncate text-xs text-slate-300 dark:text-slate-600">{progressOf(t, session)}</span>
      </span>
      <span className="inline-flex min-h-10 shrink-0 items-center rounded-xl bg-accent-400 px-3.5 text-sm font-semibold text-slate-950 dark:bg-accent-700 dark:text-white">
        {t('tracker.resumeBar.resume')}
      </span>
    </Link>
  )
}
