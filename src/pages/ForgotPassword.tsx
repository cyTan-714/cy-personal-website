import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import WorldAuth from '../components/world/WorldAuth'
import { worldError, worldInput, worldLabel } from '../components/world/worldForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { apiFetch } from '../lib/api'

// "Forgot your password?": asks the API to email a reset link, like Laravel's password.email route.
// The API answers the same whether the email has an account or not, so this page does too.
export default function ForgotPassword() {
  const { t } = useTranslation()
  usePageMeta({ title: t('accounts.forgot.title') })
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiFetch('/api/auth/forgot-password', { method: 'POST', body: { email } })
      setSentTo(email)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <meta name="robots" content="noindex" />
      <WorldAuth title={t('accounts.forgot.title')} intro={sentTo ? undefined : t('accounts.forgot.intro')}>
        {sentTo ? (
          <div className="world-ink2 space-y-4">
            <p>
              {t('accounts.forgot.sentTo')} <span className="world-ink font-semibold break-words">{sentTo}</span>
              {t('accounts.forgot.sentToEnd')}
            </p>
            <p className="text-sm">{t('accounts.forgot.noEmail')}</p>
            <Link to="/sign-in" className="world-btn-main">
              {t('accounts.forgot.backToSignIn')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className={worldLabel}>
                {t('auth.email')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={worldInput}
              />
            </div>

            {error && (
              <p role="alert" className={worldError}>
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} className="world-btn-main w-full disabled:cursor-wait disabled:opacity-60">
              {submitting ? t('accounts.forgot.sending') : t('accounts.forgot.send')}
            </button>
            <p className="world-ink2 text-center text-sm">{t('auth.wakeNote')}</p>
          </form>
        )}
      </WorldAuth>
    </>
  )
}
