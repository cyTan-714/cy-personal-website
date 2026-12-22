import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/authContext'
import ResendConfirmation from '../components/ResendConfirmation'
import WorldAuth from '../components/world/WorldAuth'
import { worldError, worldInput, worldLabel, worldLink } from '../components/world/worldForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { isEmailNotConfirmed } from '../lib/accounts'

export default function SignIn() {
  const { t } = useTranslation()
  const { auth, signIn } = useAuth()
  const location = useLocation()
  usePageMeta({ title: t('auth.signInTitle') })

  // Controlled inputs: React keeps each field's value in state, a bit like
  // old() values in a Blade form
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // The email that signed in with the right password but isn't confirmed yet, to send the link to again
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null)

  // Once signed in, go to the page that sent you here, or to your dashboard.
  // This comes after all the hooks above, because hooks must run on every render.
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'
  if (auth.status === 'signedIn') {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser's own submit, which would reload the page
    setError(null)
    setUnconfirmed(null)
    setSubmitting(true)
    try {
      // If it works, the sign-in state changes and the <Navigate> above moves you on
      await signIn(email, password)
    } catch (err) {
      if (isEmailNotConfirmed(err)) {
        setUnconfirmed(email)
      } else {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {/* React 19 moves this into the page's <head>: keeps the page out of search results */}
      <meta name="robots" content="noindex" />
      <WorldAuth
        title={t('auth.signInTitle')}
        intro={t('auth.signInIntro')}
        footer={
          <>
            {t('auth.noAccount')}
            <Link to="/sign-up" className={worldLink}>
              {t('auth.signUpLink')}
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className={worldLabel}>
              {t('auth.email')}
            </label>
            {/* autoComplete="username" tells password managers this is the account name, even as an email */}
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

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="password" className={worldLabel}>
                {t('auth.password')}
              </label>
              <Link to="/forgot-password" className={`${worldLink} text-sm`}>
                {t('accounts.forgot.link')}
              </Link>
            </div>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={worldInput}
            />
          </div>

          {/* role="alert": screen readers read the error out straight away */}
          {error && (
            <p role="alert" className={worldError}>
              {error}
            </p>
          )}

          {/* The right password, but the email isn't confirmed: say so, and offer a new link */}
          {unconfirmed && (
            <div role="alert" className="world-note space-y-3 text-sm">
              <p>{t('accounts.unconfirmed')}</p>
              <ResendConfirmation email={unconfirmed} />
            </div>
          )}

          <button type="submit" disabled={submitting} className="world-btn-main w-full disabled:cursor-wait disabled:opacity-60">
            {submitting ? t('auth.signingIn') : t('auth.signIn')}
          </button>
          <p className="world-ink2 text-center text-sm">{t('auth.wakeNote')}</p>
        </form>
      </WorldAuth>
    </>
  )
}
