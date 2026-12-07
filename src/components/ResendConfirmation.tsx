import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../lib/api'
import { secondaryButton } from './buttonStyles'
import { formError } from './formStyles'

type Props = {
  email: string
}

// "Send the link again", for an email that isn't confirmed yet. The API always answers 204 and sends at
// most one email every 2 minutes, so this says "sent" without promising more than that.
export default function ResendConfirmation({ email }: Props) {
  const { t } = useTranslation()
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function handleResend() {
    setError(null)
    setState('sending')
    try {
      await apiFetch('/api/auth/confirm-email/resend', { method: 'POST', body: { email } })
      setState('sent')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setState('idle')
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleResend}
        disabled={state !== 'idle'}
        className={`${secondaryButton} disabled:opacity-60 ${state === 'sending' ? 'disabled:cursor-wait' : ''}`}
      >
        {state === 'sending' ? t('accounts.resend.sending') : t('accounts.resend.button')}
      </button>
      <div aria-live="polite">
        {state === 'sent' && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('accounts.resend.sent')}</p>}
      </div>
      {error && (
        <p role="alert" className={`mt-2 ${formError}`}>
          {error}
        </p>
      )}
    </div>
  )
}
