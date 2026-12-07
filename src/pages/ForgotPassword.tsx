import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import PageHeader from '../components/PageHeader'
import { primaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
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
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <PageHeader title={t('accounts.forgot.title')} intro={sentTo ? undefined : t('accounts.forgot.intro')} />

      {sentTo ? (
        <section className={`${tile} max-w-md space-y-4 p-6`}>
          <p>
            {t('accounts.forgot.sentTo')} <span className="font-medium break-words text-slate-900 dark:text-white">{sentTo}</span>
            {t('accounts.forgot.sentToEnd')}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('accounts.forgot.noEmail')}</p>
          <Link to="/sign-in" className={primaryButton}>
            {t('accounts.forgot.backToSignIn')}
          </Link>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className={`${tile} max-w-md space-y-5 p-6`}>
          <div>
            <label htmlFor="email" className={fieldLabel}>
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
              className={textInput}
            />
          </div>

          {error && (
            <p role="alert" className={formError}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButton} w-full justify-center disabled:cursor-wait disabled:opacity-60`}
          >
            {submitting ? t('accounts.forgot.sending') : t('accounts.forgot.send')}
          </button>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>
        </form>
      )}
    </div>
  )
}
