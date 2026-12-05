import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from './authContext'

type Props = {
  children: ReactNode
}

// Wraps pages only the site's owner can open, like a Laravel gate on a route
// (->middleware('can:owner')). It goes inside RequireAuth, which deals with signing in first.
// Anyone else who's signed in is sent to their own dashboard. The API guards the data as well:
// it answers 403 to anyone but the owner, so hiding the page here is only for looks.
export default function RequireOwner({ children }: Props) {
  const { auth } = useAuth()

  if (auth.status === 'signedIn' && auth.user.isOwner) {
    return children
  }

  // replace: this page doesn't stay in the history, so Back doesn't bring you here again
  return <Navigate to="/dashboard" replace />
}
