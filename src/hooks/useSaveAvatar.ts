import { useState } from 'react'
import { useAuth } from '../auth/authContext'
import { saveAvatar } from '../lib/accounts'
import { avatarKey, parseAvatar, type AvatarChoice } from '../lib/avatars'

// Choosing your picture, shared by Settings > Sharing and the sheet on More: the picture you have now,
// and save() to send a new one. Like DisplayNameSetting, the new picture goes everywhere else on the
// site by asking the API who's signed in again.
export function useSaveAvatar() {
  const { auth, refreshUser } = useAuth()
  const user = auth.status === 'signedIn' ? auth.user : null
  const current = parseAvatar(user?.avatar)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [error, setError] = useState<string | null>(null)

  // Resolves true once saved, so the sheet knows it can close
  async function save(choice: AvatarChoice) {
    setStatus('saving')
    setError(null)
    try {
      await saveAvatar(avatarKey(choice))
      // Waited for, so the new picture is on the page by the time "Saved" shows
      await refreshUser().catch(() => undefined)
      setStatus('saved')
      return true
    } catch (err) {
      setStatus('failed')
      setError(err instanceof Error ? err.message : String(err))
      return false
    }
  }

  // A new choice since the last save: "Saved" no longer applies
  function touched() {
    setStatus('idle')
  }

  return { displayName: user?.displayName ?? null, current, status, error, save, touched }
}
