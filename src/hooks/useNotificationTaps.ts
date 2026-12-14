import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { onNotificationTap } from '../lib/appWorker'

// A notification tapped while the app is open moves the app to its page (a session, Members), the same
// way a tap on a link does, without starting the app again. App.tsx uses it once.
export function useNotificationTaps() {
  const navigate = useNavigate()
  useEffect(() => onNotificationTap((url) => void navigate(url)), [navigate])
}
