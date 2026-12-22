import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import WorldAuth from '../components/world/WorldAuth'
import { worldCardTitle, worldError, worldHint, worldInput, worldLabel } from '../components/world/worldForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { ApiError, apiFetch } from '../lib/api'
import { phonePlatform } from '../lib/install'

type Result = 'form' | 'done' | 'invalid'

// Where the link in the reset email lands: /reset-password?user=…&token=…. You choose a new password
// here, like Laravel's password.reset route.
export default function ResetPassword() {
  const { t } = useTranslation()
  usePageMeta({ title: t('accounts.reset.title') })
  const [params] = useSearchParams()
  const userId = params.get('user')
  const token = params.get('token')

  const [result, setResult] = useState<Result>(userId && token ? 'form' : 'invalid')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiFetch('/api/auth/reset-password', { method: 'POST', body: { userId, token, password } })
      setResult('done')
    } catch (err) {
      // 400 with field errors: the password breaks a rule, so say so by the form. 400 without them:
      // the link is old or used up.
      if (err instanceof ApiError && err.status === 400 && !err.problem?.errors) {
        setResult('invalid')
      } else {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <meta name="robots" content="noindex" />
      <WorldAuth title={t('accounts.reset.title')}>
        {result === 'form' && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="password" className={worldLabel}>
                {t('accounts.reset.newPassword')}
              </label>
              {/* new-password: password managers offer to create a strong one, and save it */}
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                aria-describedby="password-hint"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={worldInput}
              />
              <p id="password-hint" className={worldHint}>
                {t('auth.passwordHint')}
              </p>
            </div>

            {error && (
              <p role="alert" className={worldError}>
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} className="world-btn-main w-full disabled:cursor-wait disabled:opacity-60">
              {submitting ? t('accounts.reset.saving') : t('accounts.reset.save')}
            </button>
          </form>
        )}

        {result === 'done' && (
          <div className="world-ink2 space-y-4">
            <h2 className={worldCardTitle}>{t('accounts.reset.done')}</h2>
            <p>{t('accounts.reset.doneText')}</p>
            {/* The installed app keeps its own sign-in, and this link opened in the browser */}
            {phonePlatform() && <p className="text-sm">{t('install.backToApp')}</p>}
            <Link to="/sign-in" className="world-btn-main">
              {t('auth.signIn')}
            </Link>
          </div>
        )}

        {result === 'invalid' && (
          <div className="world-ink2 space-y-4">
            <h2 className={worldCardTitle}>{t('accounts.reset.invalid')}</h2>
            <p>{t('accounts.reset.invalidText')}</p>
            <Link to="/forgot-password" className="world-btn">
              {t('accounts.reset.askAgain')}
            </Link>
          </div>
        )}
      </WorldAuth>
    </>
  )
}
