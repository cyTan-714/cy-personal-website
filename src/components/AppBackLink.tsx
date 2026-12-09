import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { isInstalledApp } from '../lib/installedApp'

// The installed app has no browser Back button. The tracker's own pages don't need one (tabs and their
// own back links), but the site's other pages, like a member's page or a place page opened from the
// feed, get this at the top when you came to them from somewhere in the app. In a browser tab it never
// shows.
export default function AppBackLink() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  // 'default' is the key of the page the app opened on, which has nothing before it
  if (!isInstalledApp() || location.key === 'default') return null
  return (
    <button
      type="button"
      onClick={() => navigate(-1)}
      className="-mt-8 mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    >
      <span aria-hidden="true">←</span> {t('nav.back')}
    </button>
  )
}
