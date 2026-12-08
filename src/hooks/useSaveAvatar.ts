import { useState } from 'react'
import { useAuth, type User } from '../auth/authContext'
import { removePhoto, saveAvatar, uploadPhoto } from '../lib/accounts'
import { keyToSend, parseAvatar, photoCode, type AvatarChoice } from '../lib/avatars'

// Choosing your picture, shared by Settings > Sharing and the sheet on More: the picture you have now,
// the photo you uploaded (if any), and save, upload and remove. Like DisplayNameSetting, a change goes
// everywhere else on the site by asking the API who's signed in again.
export function useSaveAvatar() {
  const { auth, refreshUser } = useAuth()
  const user = auth.status === 'signedIn' ? auth.user : null
  const current = parseAvatar(user?.avatar)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [error, setError] = useState<string | null>(null)

  // Runs one change against the API. Resolves to the account as the API now has it, or null when it
  // failed (status and error say why), so the caller can update its own choice or close.
  async function run(request: () => Promise<User>) {
    setStatus('saving')
    setError(null)
    try {
      const updated = await request()
      // Waited for, so the new picture is on the page by the time "Saved" shows
      await refreshUser().catch(() => undefined)
      setStatus('saved')
      return updated
    } catch (err) {
      setStatus('failed')
      setError(err instanceof Error ? err.message : String(err))
      return null
    }
  }

  // A new choice since the last save: "Saved" no longer applies
  function touched() {
    setStatus('idle')
  }

  return {
    displayName: user?.displayName ?? null,
    current,
    // The code of the photo you uploaded, even while your picture is an icon
    storedPhoto: photoCode(user?.photo),
    status,
    error,
    touched,
    save: (choice: AvatarChoice) => run(() => saveAvatar(keyToSend(choice))),
    upload: (photo: Blob) => run(() => uploadPhoto(photo)),
    remove: () => run(removePhoto),
  }
}
