import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/authContext'
import { DISPLAY_NAME_MAX, saveDisplayName } from '../../lib/accounts'
import { secondaryButton } from '../buttonStyles'
import { fieldInput, formError } from '../formStyles'

// Your display name: the one thing about your account other people see, next to the sessions you
// share and your reviews. Unlike the other settings it has a Save button, so a half-typed name never
// shows up anywhere.
export default function DisplayNameSetting() {
  const { t } = useTranslation()
  const { auth, refreshUser } = useAuth()
  const current = auth.status === 'signedIn' ? (auth.user.displayName ?? '') : ''
  const [name, setName] = useState(current)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [error, setError] = useState<string | null>(null)
  const changed = name.trim() !== current

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('saving')
    setError(null)
    try {
      const user = await saveDisplayName(name.trim() || null)
      setName(user.displayName ?? '')
      setStatus('saved')
      // Updates the name everywhere else on the site. If it fails, the name is still saved.
      refreshUser().catch(() => undefined)
    } catch (err) {
      setStatus('failed')
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="display-name" className="block font-medium text-slate-900 dark:text-white">
        {t('tracker.settings.displayName')}
      </label>
      <p id="display-name-hint" className="text-sm text-slate-500 dark:text-slate-400">
        {t('auth.displayNameHint')}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          id="display-name"
          type="text"
          autoComplete="nickname"
          maxLength={DISPLAY_NAME_MAX}
          aria-describedby="display-name-hint display-name-status"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setStatus('idle')
          }}
          className={`${fieldInput} min-w-0 flex-1 basis-48`}
        />
        <button type="submit" disabled={!changed || status === 'saving'} className={`${secondaryButton} disabled:cursor-not-allowed disabled:opacity-50`}>
          {status === 'saving' ? t('tracker.settings.savingName') : t('tracker.settings.saveName')}
        </button>
      </div>
      <p id="display-name-status" aria-live="polite" className="mt-2 min-h-5 text-sm">
        {status === 'saved' && <span className="text-accent-700 dark:text-accent-400">{t('tracker.settings.nameSaved')}</span>}
        {status === 'failed' && error && <span className={formError}>{error}</span>}
      </p>
    </form>
  )
}
