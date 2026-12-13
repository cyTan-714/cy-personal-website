import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/authContext'
import PageHeader from '../components/PageHeader'
import ResendConfirmation from '../components/ResendConfirmation'
import { primaryButton, secondaryButton } from '../components/buttonStyles'
import { fieldHint, fieldLabel, formError, textInput } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { DISPLAY_NAME_MAX, HOW_YOU_KNOW_ME_MAX } from '../lib/accounts'
import { apiFetch } from '../lib/api'

type Registration = 'checking' | 'open' | 'closed' | 'unreachable'

export default function SignUp() {
  const { t, i18n } = useTranslation()
  const { auth } = useAuth()
  usePageMeta({ title: t('auth.signUpTitle') })

  const [registration, setRegistration] = useState<Registration>('checking')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [howYouKnowMe, setHowYouKnowMe] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // The email the confirmation link went to, once the account is made
  const [sentTo, setSentTo] = useState<string | null>(null)

  // Ask the API whether sign-up is open (GET /api/auth/registration).
  // `cancelled` ignores the answer if you leave the page before it arrives.
  useEffect(() => {
    let cancelled = false
    apiFetch<{ open: boolean }>('/api/auth/registration')
      .then((result) => {
        if (!cancelled) setRegistration(result.open ? 'open' : 'closed')
      })
      .catch(() => {
        if (!cancelled) setRegistration('unreachable')
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (auth.status === 'signedIn') {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        // language: the site's language now, so the confirmation email comes in it
        body: { email, password, displayName: displayName.trim() || null, howYouKnowMe: howYouKnowMe.trim(), language: i18n.language },
      })
      // No signing in yet: the email has to be confirmed first, so show where the link went
      setSentTo(email)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-8">
        <meta name="robots" content="noindex" />
        <PageHeader title={t('accounts.checkEmail.title')} />
        <section className={`${tile} max-w-md space-y-4 p-6`}>
          <p>
            {t('accounts.checkEmail.sentTo')} <span className="font-medium break-words text-slate-900 dark:text-white">{sentTo}</span>
          </p>
          <p>{t('accounts.checkEmail.next')}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('accounts.checkEmail.noEmail')}</p>
          {/* Sign-up answers the same for a taken email, so this page can't say which it was */}
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('accounts.checkEmail.alreadyHaveAccount')}</p>
          <ResendConfirmation email={sentTo} />
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* React 19 moves this into the page's <head>: keeps the page out of search results */}
      <meta name="robots" content="noindex" />
      <PageHeader title={t('auth.signUpTitle')} intro={t('auth.signUpIntro')} />

      {registration === 'checking' && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('auth.checkingSignUp')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {registration === 'unreachable' && (
        <p role="alert" className={formError}>
          {t('errors.unreachable')}
        </p>
      )}

      {registration === 'closed' && (
        <section className={`${tile} max-w-md p-6`}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t('auth.signUpClosed')}</h2>
          <p className="mt-2">{t('auth.signUpClosedMessage')}</p>
          <Link to="/" className={`mt-5 ${secondaryButton}`}>
            {t('notFound.backHome')}
          </Link>
        </section>
      )}

      {registration === 'open' && (
        <form onSubmit={handleSubmit} className={`${tile} max-w-md space-y-5 p-6`}>
          <div>
            <label htmlFor="displayName" className={fieldLabel}>
              {t('auth.displayNameOptional')}
            </label>
            {/* nickname rather than name: browsers would fill in a full name, and everyone sees this */}
            <input
              id="displayName"
              name="displayName"
              type="text"
              autoComplete="nickname"
              maxLength={DISPLAY_NAME_MAX}
              aria-describedby="displayName-hint"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className={textInput}
            />
            <p id="displayName-hint" className={fieldHint}>
              {t('auth.displayNameHint')}
            </p>
          </div>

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

          <div>
            <label htmlFor="password" className={fieldLabel}>
              {t('auth.password')}
            </label>
            {/* new-password: password managers offer to create a strong one */}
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
              className={textInput}
            />
            <p id="password-hint" className={fieldHint}>
              {t('auth.passwordHint')}
            </p>
          </div>

          <div>
            <label htmlFor="howYouKnowMe" className={fieldLabel}>
              {t('accounts.howYouKnowMe')}
            </label>
            <textarea
              id="howYouKnowMe"
              name="howYouKnowMe"
              required
              rows={3}
              maxLength={HOW_YOU_KNOW_ME_MAX}
              aria-describedby="how-hint"
              value={howYouKnowMe}
              onChange={(event) => setHowYouKnowMe(event.target.value)}
              className={`${textInput} resize-y`}
            />
            <p id="how-hint" className={fieldHint}>
              {t('accounts.howYouKnowMeHint')}
            </p>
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
            {submitting ? t('auth.signingUp') : t('auth.signUp')}
          </button>
        </form>
      )}

      <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-500 dark:text-slate-400">
        {t('auth.haveAccount')}
        <Link to="/sign-in" className='-my-3 inline-flex min-h-11 items-center font-medium text-accent-700 hover:underline dark:text-accent-400'>
          {t('auth.signIn')}
        </Link>
      </p>
    </div>
  )
}
