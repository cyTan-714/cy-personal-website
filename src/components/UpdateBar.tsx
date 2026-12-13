import { useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { usePendingSession } from '../hooks/usePendingSession'
import { applyUpdate, subscribeUpdate, updateReady } from '../lib/appWorker'
import { isFocusPath, isTrackerPath } from '../lib/trackerRoutes'

// "New version ready" after a deploy, in the installed app (lib/appWorker). Refresh switches to it and
// reloads; Later hides the bar until the app next opens, which picks up the new version anyway. It stays
// away while a session is in progress or being logged, so nothing reloads mid-workout. On a phone it sits
// above the tab bar on tracker pages, on a computer in the bottom-left corner.
export default function UpdateBar() {
  const { t } = useTranslation()
  const ready = useSyncExternalStore(subscribeUpdate, updateReady, () => false)
  const pending = usePendingSession()
  const { pathname } = useLocation()
  const [later, setLater] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  if (!ready || later || pending || isFocusPath(pathname)) return null

  const place = isTrackerPath(pathname)
    ? 'bottom-[calc(5.75rem+env(safe-area-inset-bottom))]'
    : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'

  function refresh() {
    setRefreshing(true)
    applyUpdate()
  }

  return (
    <div
      role="status"
      className={`fixed inset-x-3 z-40 flex min-h-14 items-center gap-2.5 rounded-2xl bg-slate-900 py-2 pr-2 pl-3.5 text-white shadow-lg shadow-slate-900/25 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-full sm:max-w-md dark:bg-white dark:text-slate-900 dark:shadow-black/40 ${place}`}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
        <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
      <p className="min-w-0 flex-1 text-sm leading-snug">
        <span className="block font-semibold">{refreshing ? t('app.update.refreshing') : t('app.update.title')}</span>
        <span className="block text-slate-300 dark:text-slate-600">{t('app.update.text')}</span>
      </p>
      {!refreshing && (
        <>
          <button
            type="button"
            onClick={() => setLater(true)}
            className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-2.5 text-sm font-semibold text-slate-300 transition hover:text-white dark:text-slate-600 dark:hover:text-slate-900"
          >
            {t('app.update.later')}
          </button>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-accent-700 px-3.5 text-sm font-semibold text-white transition hover:bg-accent-800"
          >
            {t('app.update.refresh')}
          </button>
        </>
      )}
    </div>
  )
}
