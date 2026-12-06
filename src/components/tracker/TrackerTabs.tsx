import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { resumePath, type PendingSession } from '../../lib/pendingSession'
import { TAB_PATHS, TRACKER_TABS, type TrackerTab } from '../../lib/trackerRoutes'

type Props = {
  active: TrackerTab | null // the tab the current page belongs to
  pending: PendingSession | null // a session in progress on this device
  onStart: () => void // opens the start sheet
}

// The tracker's five tabs, drawn two ways: a bar fixed to the bottom of a phone's screen (TabBar),
// and a row at the top of the page from 640px wide (TabRow). Log is a button that opens the start
// sheet over the page you're on. While a session is in progress, it becomes Live (or Resume) and
// opens that session instead.

function HomeIcon({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  )
}

function HistoryIcon({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </svg>
  )
}

function WeightIcon({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5" r="3" />
      <path d="M6.5 8a2 2 0 0 0-1.9 1.5L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.9-2.5L19.4 9.5A2 2 0 0 0 17.5 8Z" />
    </svg>
  )
}

function MoreIcon({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="7" x="3" y="3" rx="1.5" />
      <rect width="7" height="7" x="14" y="3" rx="1.5" />
      <rect width="7" height="7" x="14" y="14" rx="1.5" />
      <rect width="7" height="7" x="3" y="14" rx="1.5" />
    </svg>
  )
}

// A plus to start a session; while one is in progress, a dumbbell (gym) or a mountain (bouldering)
function LogIcon({ size, pending }: { size: number; pending: PendingSession | null }) {
  if (pending?.type === 'bouldering') {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
      </svg>
    )
  }
  if (pending) {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
      </svg>
    )
  }
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  )
}

function TabIcon({ tab, size, pending }: { tab: TrackerTab; size: number; pending: PendingSession | null }) {
  switch (tab) {
    case 'home':
      return <HomeIcon size={size} />
    case 'history':
      return <HistoryIcon size={size} />
    case 'log':
      return <LogIcon size={size} pending={pending} />
    case 'weight':
      return <WeightIcon size={size} />
    case 'more':
      return <MoreIcon size={size} />
  }
}

// Where a tab goes (null for Log without a session: it opens the start sheet), and what it's called.
// "Live" while a session is running, "Resume" while one added afterwards (or one that's finished but
// not saved) waits on this device.
function useTab(pending: PendingSession | null) {
  const { t } = useTranslation()
  return (tab: TrackerTab): { to: string | null; label: string } => {
    if (tab === 'log' && !pending) return { to: null, label: t('tracker.tabs.log') }
    if (tab !== 'log' || !pending) return { to: TAB_PATHS[tab], label: t(`tracker.tabs.${tab}`) }
    const live = pending.mode === 'live' && !pending.reviewing
    return { to: resumePath(pending), label: live ? t('tracker.tabs.live') : t('tracker.tabs.resume') }
  }
}

// Phones: fixed to the bottom of the screen, with Log raised in the middle. The bottom padding of the
// safe-area inset keeps the labels clear of the iPhone's home bar (index.html's viewport-fit=cover makes
// that value work). The comment doesn't spell the class out: Tailwind reads comments too, and a class
// written with "..." in it becomes a CSS rule the build warns about.
export function TabBar({ active, pending, onStart }: Props) {
  const { t } = useTranslation()
  const tabOf = useTab(pending)
  return (
    <nav
      aria-label={t('tracker.tabs.label')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden dark:border-slate-800 dark:bg-slate-900/95"
    >
      <ul className="grid grid-cols-5 items-end px-1.5 pt-1.5 pb-2">
        {TRACKER_TABS.map((tab) => {
          const { to, label } = tabOf(tab)
          const current = tab === active
          if (tab === 'log') {
            const logClass =
              'flex min-h-13 w-full flex-col items-center justify-end gap-0.5 text-[11px] font-semibold text-slate-900 dark:text-white'
            const content = (
              <>
                <span className="relative -mt-6.5 flex size-13.5 items-center justify-center rounded-[18px] bg-accent-700 text-white shadow-lg shadow-accent-700/30 dark:bg-accent-400 dark:text-slate-950 dark:shadow-accent-400/20">
                  <LogIcon size={pending ? 24 : 26} pending={pending} />
                  {pending && (
                    <span className="absolute -top-0.75 -right-0.75 size-3.5 rounded-full border-3 border-white bg-accent-400 dark:border-slate-900 dark:bg-accent-200" />
                  )}
                </span>
                {label}
                {pending && <span className="sr-only">{t('tracker.tabs.resumeHint', { title: pending.title })}</span>}
              </>
            )
            return (
              <li key={tab}>
                {to ? (
                  <Link to={to} aria-current={current ? 'page' : undefined} className={logClass}>
                    {content}
                  </Link>
                ) : (
                  <button type="button" onClick={onStart} aria-haspopup="dialog" className={logClass}>
                    {content}
                  </button>
                )}
              </li>
            )
          }
          return (
            <li key={tab}>
              <Link
                to={to ?? TAB_PATHS[tab]}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-13 flex-col items-center justify-center gap-0.5 text-[11px] ${
                  current ? 'font-semibold text-accent-700 dark:text-accent-400' : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
              >
                <TabIcon tab={tab} size={22} pending={pending} />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

// From 640px wide: a row of tabs at the top of each tracker page, under the site's menu
export function TabRow({ active, pending, onStart }: Props) {
  const { t } = useTranslation()
  const tabOf = useTab(pending)
  return (
    <nav aria-label={t('tracker.tabs.label')} className="mb-8 hidden sm:block">
      <ul className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {TRACKER_TABS.map((tab) => {
          const { to, label } = tabOf(tab)
          const current = tab === active
          const colour = current
            ? 'bg-accent-50 text-accent-800 dark:bg-accent-400/10 dark:text-accent-300'
            : tab === 'log'
              ? 'text-accent-700 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-400/10'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
          const tabClass = `inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition ${colour}`
          const content = (
            <>
              <TabIcon tab={tab} size={18} pending={tab === 'log' ? pending : null} />
              {label}
              {tab === 'log' && pending && (
                <>
                  <span aria-hidden="true" className="size-2 rounded-full bg-accent-500 dark:bg-accent-400" />
                  <span className="sr-only">{t('tracker.tabs.resumeHint', { title: pending.title })}</span>
                </>
              )}
            </>
          )
          return (
            <li key={tab}>
              {to ? (
                <Link to={to} aria-current={current ? 'page' : undefined} className={tabClass}>
                  {content}
                </Link>
              ) : (
                <button type="button" onClick={onStart} aria-haspopup="dialog" className={tabClass}>
                  {content}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
