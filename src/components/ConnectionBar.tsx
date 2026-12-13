import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useOnline } from '../hooks/useOnline'

// How long "Back online" stays before it goes
const BACK_ONLINE_MS = 3000

type Props = {
  tracker: boolean // on a tracker page, the bar also says that what you log stays on this device
}

// A bar at the top of the page while the device has no connection, then "Back online" for a few
// seconds. The pages themselves say what they can't load (OfflineCard) and load again by themselves
// when the connection is back (useRefreshOnReturn).
export default function ConnectionBar({ tracker }: Props) {
  const { t } = useTranslation()
  const online = useOnline()
  const [wasOffline, setWasOffline] = useState(!online)
  const [backOnline, setBackOnline] = useState(false)

  // Worked out while rendering (React's "adjust state when a value changes"), so there's no extra
  // render with the wrong bar
  if (!online && !wasOffline) {
    setWasOffline(true)
    setBackOnline(false)
  }
  if (online && wasOffline) {
    setWasOffline(false)
    setBackOnline(true)
  }

  useEffect(() => {
    if (!backOnline) return
    const timer = window.setTimeout(() => setBackOnline(false), BACK_ONLINE_MS)
    return () => window.clearTimeout(timer)
  }, [backOnline])

  // The status region stays on the page, so screen readers announce each change
  return (
    <div role="status">
      {!online && (
        <div className="mb-4 flex max-w-2xl items-center gap-2.5 rounded-2xl bg-slate-900 px-3.5 py-2.5 text-sm text-white dark:bg-white dark:text-slate-900">
          <CloudOffIcon />
          <p className="min-w-0 leading-snug">
            <span className="block font-semibold">{t('app.offlineBar.title')}</span>
            {tracker && <span className="block text-slate-300 dark:text-slate-600">{t('app.offlineBar.tracker')}</span>}
          </p>
        </div>
      )}
      {online && backOnline && (
        <p className="mb-4 flex max-w-2xl items-center gap-2.5 rounded-2xl bg-accent-700 px-3.5 py-2.5 text-sm font-semibold text-white dark:bg-accent-400 dark:text-slate-950">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          {t('app.backOnline')}
        </p>
      )}
    </div>
  )
}

export function CloudOffIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="m2 2 20 20" />
      <path d="M5.8 5.8A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.3-.2" />
      <path d="M21.5 15.9A4.5 4.5 0 0 0 17.5 10h-1.8A7 7 0 0 0 9.6 5.2" />
    </svg>
  )
}
