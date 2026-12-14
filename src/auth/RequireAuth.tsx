import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router'
import OfflineCard from '../components/OfflineCard'
import { useOnline } from '../hooks/useOnline'
import WaitingForApproval from '../components/WaitingForApproval'
import { isApproved, useAuth } from './authContext'

type Props = {
  children: ReactNode
}

// Wraps pages only you can open, a bit like Laravel's auth middleware on a route.
// Signed in: shows the page. Signed out: sends you to the sign-in page and remembers
// where you were going. Still checking: shows a short message. Signed in but still waiting for the
// owner's approval: the waiting screen instead of the page, so the tracker doesn't even download.
// Opened with no connection (the installed app in airplane mode): a "you're offline" card, and the page
// appears by itself once the device is back online.
// The API turns a waiting account away too (403), so this is for the screen, not for safety.
export default function RequireAuth({ children }: Props) {
  const { t } = useTranslation()
  const { auth, refreshUser } = useAuth()
  const online = useOnline()
  const location = useLocation()

  if (auth.status === 'checking') {
    return (
      <div aria-live="polite" className="py-24 text-center text-slate-500 dark:text-slate-400">
        <p>{t('auth.checking')}</p>
        <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
      </div>
    )
  }

  if (auth.status === 'offline') {
    // Try again asks the API once more; still no reply leaves the card where it is. While the device
    // says it's online, the card says the server couldn't be reached instead.
    return <OfflineCard unreachable={online} onRetry={() => void refreshUser().catch(() => {})} />
  }

  if (auth.status === 'signedOut') {
    // replace: the sign-in page takes this page's place in the history, so Back doesn't loop
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
  }

  if (!isApproved(auth.user)) {
    return <WaitingForApproval user={auth.user} />
  }

  return children
}
