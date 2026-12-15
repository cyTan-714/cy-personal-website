import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import OfflineCard from '../components/OfflineCard'
import WakeScreen from '../components/WakeScreen'
import { useOnline } from '../hooks/useOnline'
import WaitingForApproval from '../components/WaitingForApproval'
import { isApproved, useAuth } from './authContext'

type Props = {
  children: ReactNode
}

// Wraps pages only you can open, a bit like Laravel's auth middleware on a route.
// Signed in: shows the page. Signed out: sends you to the sign-in page and remembers
// where you were going. Still checking (the free server may be waking up): the wake-up screen, Pip's
// home (WakeScreen), and if you set Pip off doing something, Pip finishes it (2 seconds at most) before
// the page opens. Signed in but still waiting for the
// owner's approval: the waiting screen instead of the page, so the tracker doesn't even download.
// Opened with no connection (the installed app in airplane mode): a "you're offline" card, and the page
// appears by itself once the device is back online.
// The API turns a waiting account away too (403), so this is for the screen, not for safety.
export default function RequireAuth({ children }: Props) {
  const { auth, refreshUser } = useAuth()
  const online = useOnline()
  const location = useLocation()
  const checking = auth.status === 'checking'
  // Pip is walking to something or doing it on the wake-up screen
  const [pipBusy, setPipBusy] = useState(false)

  // The check is over but Pip is still busy: wait for Pip, but never more than 2 seconds
  useEffect(() => {
    if (checking || !pipBusy) return
    const timer = setTimeout(() => setPipBusy(false), 2000)
    return () => clearTimeout(timer)
  }, [checking, pipBusy])

  if (checking || pipBusy) {
    return <WakeScreen closing={!checking} onBusyChange={setPipBusy} />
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
