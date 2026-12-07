import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/authContext'
import PageHeader from '../components/PageHeader'
import ResendConfirmation from '../components/ResendConfirmation'
import { primaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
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
    <div className="space-y-8">
      {/* React 19 moves this into the page's <head>: keeps the page out of search results */}
      <meta name="robots" content="noindex" />
      <PageHeader title={t('auth.signInTitle')} intro={t('auth.signInIntro')} />

      <form onSubmit={handleSubmit} className={`${tile} max-w-md space-y-5 p-6`}>
        <div>
          <label htmlFor="email" className={fieldLabel}>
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
            className={textInput}
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="password" className={fieldLabel}>
              {t('auth.password')}
            </label>
            {/* min-h-11 with -my-3: a 44px tall tap area that doesn't push the field down */}
            <Link
              to="/forgot-password"
              className="-my-3 inline-flex min-h-11 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400"
            >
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
            className={textInput}
          />
        </div>

        {/* role="alert": screen readers read the error out straight away */}
        {error && (
          <p role="alert" className={formError}>
            {error}
          </p>
        )}

        {/* The right password, but the email isn't confirmed: say so, and offer a new link */}
        {unconfirmed && (
          <div role="alert" className="space-y-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            <p>{t('accounts.unconfirmed')}</p>
            <ResendConfirmation email={unconfirmed} />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`${primaryButton} w-full justify-center disabled:cursor-wait disabled:opacity-60`}
        >
          {submitting ? t('auth.signingIn') : t('auth.signIn')}
        </button>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>
      </form>

      {/* -my-3 keeps the 44px tap area from adding space around the line */}
      <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-500 dark:text-slate-400">
        {t('auth.noAccount')}
        <Link to="/sign-up" className='-my-3 inline-flex min-h-11 items-center font-medium text-accent-700 hover:underline dark:text-accent-400'>
          {t('auth.signUpLink')}
        </Link>
      </p>
    </div>
  )
}
